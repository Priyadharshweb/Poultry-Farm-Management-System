package com.poultry.service;
import com.poultry.dto.AdminDto;
import com.poultry.entity.AppUser;
import com.poultry.entity.Farm;
import com.poultry.entity.FarmOwnershipLog;
import com.poultry.entity.FeedSupplier;
import com.poultry.entity.UserFarm;
import com.poultry.entity.UserSupplier;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.AppUserRepository;
import com.poultry.repository.FarmOwnershipLogRepository;
import com.poultry.repository.FarmRepository;
import com.poultry.repository.FeedSupplierRepository;
import com.poultry.repository.UserFarmRepository;
import com.poultry.repository.UserSupplierRepository;
import com.poultry.security.AuthUser;
import com.poultry.security.FarmAccess;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.InvalidDataAccessResourceUsageException;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/** ADMIN-only operations (the URL rule in SecurityConfig guards the controller; user() is re-checked here). */
@Service
@RequiredArgsConstructor
public class AdminService {

    private final AppUserRepository users;
    private final FarmRepository farms;
    private final UserFarmRepository userFarms;
    private final FarmAccess access;
    private final FarmOwnershipLogRepository ownershipLog;
    private final FeedSupplierRepository suppliers;
    private final UserSupplierRepository userSuppliers;

    // ------------------------------------------------------------------ users

    @Transactional(readOnly = true)
    public List<AdminDto.UserRow> users(String status, String role) {
        requireAdmin();
        Map<Long, Long> farmCounts = new HashMap<>();
        userFarms.findAllLinks().forEach(l -> farmCounts.merge(l.getUserId(), 1L, Long::sum));
        return users.findAllByOrderByUserIdDesc().stream()
                .filter(u -> status == null || status.equalsIgnoreCase(u.getApprovalStatus()))
                .filter(u -> role == null || role.equalsIgnoreCase(u.getRole()))
                .map(u -> AdminDto.UserRow.from(u, farmCounts.getOrDefault(u.getUserId(), 0L)))
                .toList();
    }

    @Transactional
    public AdminDto.UserRow approve(Long userId) {
        AuthUser admin = requireAdmin();
        AppUser u = user(userId);
        if (!"PENDING".equals(u.getApprovalStatus())) {
            throw new ConflictException("Only a PENDING account can be approved; this one is "
                    + u.getApprovalStatus() + ".");
        }
        u.setApprovalStatus("APPROVED");
        u.setEnabled(1);
        u.setApprovedBy(admin.id());
        u.setApprovedAt(LocalDateTime.now());
        users.saveAndFlush(u);
        return AdminDto.UserRow.from(u, userFarms.countByUserId(userId));
    }

    @Transactional
    public AdminDto.UserRow reject(Long userId) {
        AuthUser admin = requireAdmin();
        AppUser u = user(userId);
        if (!"PENDING".equals(u.getApprovalStatus())) {
            throw new ConflictException("Only a PENDING account can be rejected; this one is "
                    + u.getApprovalStatus() + ".");
        }
        u.setApprovalStatus("REJECTED");
        u.setEnabled(0);
        u.setApprovedBy(admin.id());
        u.setApprovedAt(LocalDateTime.now());
        users.saveAndFlush(u);
        return AdminDto.UserRow.from(u, userFarms.countByUserId(userId));
    }

    // ------------------------------------------------------------------ farm ownership

    @Transactional(readOnly = true)
    public List<AdminDto.FarmRow> farms() {
        requireAdmin();
        Map<Long, Long> ownerByFarm = new HashMap<>();
        userFarms.findAllLinks().forEach(l -> ownerByFarm.put(l.getFarmId(), l.getUserId()));
        Map<Long, AppUser> owners = new HashMap<>();
        users.findAllById(ownerByFarm.values().stream().distinct().toList())
                .forEach(u -> owners.put(u.getUserId(), u));
        return farms.findAll(Sort.by("farmCode")).stream()
                .map(f -> AdminDto.FarmRow.of(f, owners.get(ownerByFarm.get(f.getFarmId()))))
                .toList();
    }

    /**
     * Gives a farm that has NO owner to one approved Farm Manager. A farm that already has an owner is never
     * re-assigned (409): one farm, exactly one owner. The USER_FARMS primary key (farm_id) enforces this in the
     * database too, so two simultaneous assignments cannot both succeed.
     */
    @Transactional
    public AdminDto.FarmRow assignFarm(Long farmId, Long userId) {
        AuthUser admin = requireAdmin();
        Farm farm = farms.findById(farmId).orElseThrow(() -> new ResourceNotFoundException("Farm", farmId));
        AppUser manager = user(userId);
        requireApprovedManager(manager, "own a farm");
        Optional<Long> current = userFarms.findOwnerId(farmId);
        if (current.isPresent()) {
            if (current.get().equals(userId)) {
                return AdminDto.FarmRow.of(farm, manager);                       // already theirs: nothing to do
            }
            String owner = users.findById(current.get()).map(AppUser::getUsername).orElse("another Farm Manager");
            throw new ConflictException("Farm " + farm.getFarmCode() + " is already owned by " + owner
                    + ". A farm can have only one owner, so it cannot be assigned again.");
        }
        try {
            userFarms.insertOwner(farmId, userId);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("Farm " + farm.getFarmCode()
                    + " was just assigned to another Farm Manager. A farm can have only one owner.");
        }
        record(farmId, FarmOwnershipLog.ASSIGN, null, userId, admin.id(), null);   // same transaction
        return AdminDto.FarmRow.of(farm, manager);
    }

    /**
     * Moves a farm to another approved Farm Manager, in ONE transaction:
     *   1. lock the farm's ownership row (SELECT ... FOR UPDATE), so two transfers cannot interleave;
     *   2. refuse if the owner is no longer the one the Admin saw (expectedCurrentOwnerId);
     *   3. UPDATE that single USER_FARMS row (farm_id is its primary key: there is never a second owner);
     *   4. write the FARM_OWNERSHIP_LOG entry.
     * If any step fails everything is rolled back. Sheds, flocks and all operational records follow the farm
     * automatically (they are reached through the farm); nothing else is copied or moved.
     * Purchase orders created earlier keep their original supplier as history.
     */
    @Transactional
    public AdminDto.FarmRow transferFarm(Long farmId, AdminDto.TransferRequest r) {
        AuthUser admin = requireAdmin();
        Farm farm = farms.findById(farmId).orElseThrow(() -> new ResourceNotFoundException("Farm", farmId));
        AppUser target = user(r.newOwnerId());
        requireApprovedManager(target, "receive the farm");

        UserFarm link = userFarms.lockByFarmId(farmId).orElseThrow(() -> new ConflictException(
                "Farm " + farm.getFarmCode() + " has no owner yet, so there is nothing to transfer. Assign it instead."));
        Long currentOwner = link.getUserId();
        if (!currentOwner.equals(r.expectedCurrentOwnerId())) {
            String now = users.findById(currentOwner).map(AppUser::getUsername).orElse("another Farm Manager");
            throw new ConflictException("Farm " + farm.getFarmCode() + " is now owned by " + now
                    + ", not by the manager you were shown. Reload the page and review before transferring.");
        }
        if (currentOwner.equals(target.getUserId())) {
            throw new BusinessRuleException("That Farm Manager already owns farm " + farm.getFarmCode() + ".");
        }
        if (userFarms.transferOwner(farmId, currentOwner, target.getUserId()) != 1) {
            throw new ConflictException("Farm " + farm.getFarmCode() + " changed hands while transferring. Nothing was changed.");
        }
        record(farmId, FarmOwnershipLog.TRANSFER, currentOwner, target.getUserId(), admin.id(), r.reason());
        return AdminDto.FarmRow.of(farm, target);
    }

    /** Newest first. */
    @Transactional(readOnly = true)
    public List<AdminDto.OwnershipEvent> farmHistory(Long farmId) {
        requireAdmin();
        farms.findById(farmId).orElseThrow(() -> new ResourceNotFoundException("Farm", farmId));
        List<FarmOwnershipLog> rows;
        try {
            rows = ownershipLog.findByFarmIdOrderByLogIdDesc(farmId);
        } catch (InvalidDataAccessResourceUsageException ex) {
            throw historyUnavailable();
        }
        Set<Long> ids = new HashSet<>();
        rows.forEach(e -> {
            if (e.getFromUserId() != null) ids.add(e.getFromUserId());
            ids.add(e.getToUserId());
            ids.add(e.getChangedBy());
        });
        Map<Long, String> names = new HashMap<>();
        users.findAllById(ids).forEach(u -> names.put(u.getUserId(), u.getUsername()));
        return rows.stream().map(e -> new AdminDto.OwnershipEvent(e.getLogId(), e.getAction(),
                e.getFromUserId(), e.getFromUserId() == null ? null : names.get(e.getFromUserId()),
                e.getToUserId(), names.get(e.getToUserId()), names.get(e.getChangedBy()),
                e.getReason(), e.getChangedAt())).toList();
    }

    // ------------------------------------------------------------------ supplier ownership

    @Transactional(readOnly = true)
    public List<AdminDto.SupplierRow> suppliers() {
        requireAdmin();
        Map<Long, Long> ownerBySupplier = new HashMap<>();
        userSuppliers.findAllLinks().forEach(l -> ownerBySupplier.put(l.getSupplierId(), l.getUserId()));
        Map<Long, AppUser> owners = new HashMap<>();
        users.findAllById(ownerBySupplier.values().stream().distinct().toList())
                .forEach(u -> owners.put(u.getUserId(), u));
        return suppliers.findAll(Sort.by("supplierCode")).stream()
                .map(s -> AdminDto.SupplierRow.of(s, owners.get(ownerBySupplier.get(s.getSupplierId()))))
                .toList();
    }

    /**
     * Gives a supplier that has NO owner to one approved Farm Manager. A supplier belongs to exactly one manager
     * (USER_SUPPLIERS.SUPPLIER_ID is the primary key), so an owned supplier is never re-assigned (409).
     */
    @Transactional
    public AdminDto.SupplierRow assignSupplier(Long supplierId, Long userId) {
        requireAdmin();
        FeedSupplier supplier = suppliers.findById(supplierId)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier", supplierId));
        AppUser manager = user(userId);
        requireApprovedManager(manager, "own a supplier");
        Optional<Long> current = userSuppliers.findOwnerId(supplierId);
        if (current.isPresent()) {
            if (current.get().equals(userId)) {
                return AdminDto.SupplierRow.of(supplier, manager);
            }
            String owner = users.findById(current.get()).map(AppUser::getUsername).orElse("another Farm Manager");
            throw new ConflictException("Supplier " + supplier.getSupplierCode() + " is already owned by " + owner
                    + ". A supplier belongs to only one Farm Manager, so it cannot be assigned again.");
        }
        try {
            userSuppliers.insertOwner(supplierId, userId);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("Supplier " + supplier.getSupplierCode()
                    + " was just assigned to another Farm Manager. A supplier belongs to only one manager.");
        }
        return AdminDto.SupplierRow.of(supplier, manager);
    }

    // ------------------------------------------------------------------ helpers

    private AuthUser requireAdmin() {
        AuthUser u = access.user();
        if (!u.isAdmin()) {
            throw new com.poultry.exception.ForbiddenException("Administrator access is required.");
        }
        return u;
    }

    /** Only an approved, enabled FARM_MANAGER may own farms or suppliers. */
    private void requireApprovedManager(AppUser u, String what) {
        if (!AuthUser.FARM_MANAGER.equals(u.getRole())) {
            throw new BusinessRuleException("Only a Farm Manager can " + what + ".");
        }
        if (!u.canSignIn()) {
            throw new BusinessRuleException("The Farm Manager must be approved and enabled before they can " + what + ".");
        }
    }

    /** Writes the history entry inside the caller's transaction; if the table is missing nothing is changed. */
    private void record(Long farmId, String action, Long from, Long to, Long adminId, String reason) {
        String why = (reason == null || reason.isBlank()) ? null : reason.trim();
        try {
            ownershipLog.saveAndFlush(new FarmOwnershipLog(farmId, action, from, to, adminId, why));
        } catch (InvalidDataAccessResourceUsageException ex) {
            throw historyUnavailable();
        }
    }

    private BusinessRuleException historyUnavailable() {
        return new BusinessRuleException("The ownership history table FARM_OWNERSHIP_LOG is not available "
                + "(migration 05 has not been applied). Nothing was changed.");
    }

    private AppUser user(Long id) {
        return users.findById(id).orElseThrow(() -> new ResourceNotFoundException("User", id));
    }
}

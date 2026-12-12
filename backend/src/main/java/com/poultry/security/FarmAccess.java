package com.poultry.security;

import com.poultry.entity.Farm;
import com.poultry.entity.FeedSupplier;
import com.poultry.entity.Flock;
import com.poultry.entity.Shed;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ForbiddenException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.exception.UnauthorizedException;
import com.poultry.repository.UserFarmRepository;
import com.poultry.repository.UserSupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

/**
 * The single place where "who owns what" is decided, always from the authenticated user's id and the USER_FARMS /
 * USER_SUPPLIERS tables. It never looks at USERS.FARM_ID, USER_SHEDS or user-reference columns such as
 * RECORDED_BY / ISSUED_BY / CREATED_BY / APPROVED_BY (those only say who performed an action).
 *
 * A record that exists but belongs to someone else is reported exactly like a record that does not exist (404),
 * so ids cannot be probed. ADMIN is unrestricted.
 */
@Component
@RequiredArgsConstructor
public class FarmAccess {

    private final UserFarmRepository userFarms;
    private final UserSupplierRepository userSuppliers;

    /** The farms the caller may use. {@code all} is true only for ADMIN. */
    public record Scope(boolean all, Set<Long> farmIds) {
        public boolean allows(Long farmId) {
            return all || (farmId != null && farmIds.contains(farmId));
        }
    }

    // ------------------------------------------------------------------ who is calling

    public AuthUser user() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof AuthUser u)) {
            throw new UnauthorizedException("Please sign in to continue.");
        }
        return u;
    }

    public boolean isAdmin() {
        return user().isAdmin();
    }

    /** Only a Farm Manager may create farms: every farm must have exactly one owning Farm Manager. */
    public AuthUser requireFarmManager() {
        AuthUser u = user();
        if (!u.isFarmManager()) {
            throw new ForbiddenException("Only a Farm Manager can create a farm. Each farm is owned by exactly "
                    + "one Farm Manager (an Admin assigns existing farms from the Administration page).");
        }
        return u;
    }

    /** Only a Farm Manager may create suppliers: every supplier belongs to exactly one Farm Manager. */
    public AuthUser requireSupplierManager() {
        AuthUser u = user();
        if (!u.isFarmManager()) {
            throw new ForbiddenException("Only a Farm Manager can create a supplier. Each supplier belongs to exactly "
                    + "one Farm Manager (an Admin can assign an unowned supplier from the Administration page).");
        }
        return u;
    }

    // ------------------------------------------------------------------ farm scope

    public Scope scope() {
        AuthUser u = user();
        if (u.isAdmin()) {
            return new Scope(true, Set.of());
        }
        return new Scope(false, new HashSet<>(userFarms.findFarmIdsByUserId(u.id())));
    }

    public Farm own(Farm farm) {
        requireFarmId(farm.getFarmId(), "Farm", farm.getFarmId());
        return farm;
    }

    public Shed own(Shed shed) {
        requireFarmId(shed.getFarm().getFarmId(), "Shed", shed.getShedId());
        return shed;
    }

    public Flock own(Flock flock) {
        requireFarmId(farmIdOf(flock), "Flock", flock.getFlockId());
        return flock;
    }

    public static Long farmIdOf(Flock flock) {
        return flock.getShed().getFarm().getFarmId();
    }

    /** Throws 404 (never 403) when the farm is not in the caller's scope. */
    public void requireFarmId(Long farmId, String label, Object id) {
        if (!scope().allows(farmId)) {
            throw new ResourceNotFoundException(label, id);
        }
    }

    /** Called right after a farm is inserted, in the same transaction, to record its single owner. */
    public void registerOwner(Long farmId, Long userId) {
        userFarms.insertOwner(farmId, userId);
    }

    // ------------------------------------------------------------------ suppliers

    /** Called right after a supplier is inserted, in the same transaction, to record its single owner. */
    public void registerSupplierOwner(Long supplierId, Long userId) {
        userSuppliers.insertOwner(supplierId, userId);
    }

    /** Supplier ids the caller may see; null means "all" (ADMIN). */
    public Set<Long> supplierIds() {
        AuthUser u = user();
        return u.isAdmin() ? null : new HashSet<>(userSuppliers.findSupplierIdsByUserId(u.id()));
    }

    public FeedSupplier own(FeedSupplier supplier) {
        AuthUser u = user();
        if (!u.isAdmin() && !userSuppliers.existsBySupplierIdAndUserId(supplier.getSupplierId(), u.id())) {
            throw new ResourceNotFoundException("Supplier", supplier.getSupplierId());
        }
        return supplier;
    }

    /** A purchase order may only join a supplier and a farm that belong to the same Farm Manager. */
    public void requireSameOwner(FeedSupplier supplier, Farm farm) {
        Long farmOwner = userFarms.findOwnerId(farm.getFarmId()).orElse(null);
        Long supplierOwner = userSuppliers.findOwnerId(supplier.getSupplierId()).orElse(null);
        if (farmOwner == null || !farmOwner.equals(supplierOwner)) {
            throw new BusinessRuleException("Supplier " + supplier.getSupplierCode() + " and farm "
                    + farm.getFarmCode() + " must belong to the same Farm Manager.");
        }
    }
}

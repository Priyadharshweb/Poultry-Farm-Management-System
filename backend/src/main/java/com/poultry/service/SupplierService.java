package com.poultry.service;

import com.poultry.dto.SupplierDto;
import com.poultry.entity.FeedSupplier;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.FeedSupplierRepository;
import com.poultry.security.AuthUser;
import com.poultry.security.FarmAccess;
import com.poultry.util.Rules;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

/**
 * Suppliers belong to exactly one Farm Manager (USER_SUPPLIERS.SUPPLIER_ID is the primary key). A manager sees and
 * edits only their own suppliers; the creator becomes the owner in the same transaction. Admins see all suppliers
 * and assign unowned ones from the Administration page, but do not create ownerless suppliers.
 * There is deliberately no delete: a supplier that has purchase orders cannot be removed anyway.
 */
@Service
@RequiredArgsConstructor
public class SupplierService {

    private final FeedSupplierRepository repo;
    private final FarmAccess access;

    @Transactional(readOnly = true)
    public List<SupplierDto.Response> findAll() {
        Set<Long> visible = access.supplierIds();           // null = ADMIN (all suppliers)
        return repo.findAll(Sort.by("supplierCode")).stream()
                .filter(s -> visible == null || visible.contains(s.getSupplierId()))
                .map(SupplierDto.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public SupplierDto.Response findById(Long id) {
        return SupplierDto.Response.from(get(id));
    }

    @Transactional
    public SupplierDto.Response create(SupplierDto.Request r) {
        AuthUser owner = access.requireSupplierManager();   // the creator becomes the supplier's single owner
        String code = Rules.code(r.supplierCode());
        if (repo.existsBySupplierCode(code)) {
            throw new ConflictException("Supplier code '" + code + "' already exists.");
        }
        FeedSupplier s = new FeedSupplier();
        apply(s, r, code);
        FeedSupplier saved;
        try {
            saved = repo.saveAndFlush(s);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("A supplier with these details already exists.");
        }
        access.registerSupplierOwner(saved.getSupplierId(), owner.id());    // same transaction: supplier + owner, or neither
        return SupplierDto.Response.from(saved);
    }

    @Transactional
    public SupplierDto.Response update(Long id, SupplierDto.Request r) {
        FeedSupplier s = get(id);                           // 404 if it belongs to another manager
        String code = Rules.code(r.supplierCode());
        if (repo.existsBySupplierCodeAndSupplierIdNot(code, id)) {
            throw new ConflictException("Supplier code '" + code + "' already exists.");
        }
        apply(s, r, code);
        try {
            return SupplierDto.Response.from(repo.saveAndFlush(s));
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("A supplier with these details already exists.");
        }
    }

    private FeedSupplier get(Long id) {
        return access.own(repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Supplier", id)));
    }

    private void apply(FeedSupplier s, SupplierDto.Request r, String code) {
        s.setSupplierCode(code);
        s.setSupplierName(r.supplierName().trim());
        s.setContactPerson(r.contactPerson());
        s.setPhone(r.phone());
        s.setEmail(r.email());
        s.setAddress(r.address());
        s.setGstNumber(r.gstNumber());
        s.setStatus(r.status() != null ? r.status() : "ACTIVE");
    }
}

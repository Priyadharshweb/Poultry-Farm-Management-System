package com.poultry.service;

import com.poultry.security.FarmAccess;
import com.poultry.dto.FeedPoDto;
import com.poultry.entity.Farm;
import com.poultry.entity.FeedPo;
import com.poultry.entity.FeedSupplier;
import com.poultry.entity.FeedType;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.FarmRepository;
import com.poultry.repository.FeedPoRepository;
import com.poultry.repository.FeedSupplierRepository;
import com.poultry.repository.FeedTypeRepository;
import com.poultry.util.Dates;
import com.poultry.util.Rules;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Phase 2 covers PO create / read / update / cancel / delete. Goods Receipt, Invoice and Payment
 * (which move a PO through PARTIALLY_RECEIVED -> RECEIVED -> INVOICED -> PAID) come in the
 * Procure-to-Pay phase.
 */
@Service
@RequiredArgsConstructor
public class FeedPoService {

    private static final Set<String> EDITABLE = Set.of("CREATED", "APPROVED");
    private static final Set<String> DELETABLE = Set.of("CREATED", "CANCELLED");

    private final FeedPoRepository repo;
    private final FeedSupplierRepository supplierRepo;
    private final FarmRepository farmRepo;
    private final FeedTypeRepository feedTypeRepo;
    private final FarmAccess access;

    @Transactional(readOnly = true)
    public List<FeedPoDto.Response> findAll(Long farmId, Long supplierId, String status,
                                            LocalDate from, LocalDate to) {
        Sort sort = Sort.by(Sort.Direction.DESC, "poDate").and(Sort.by("poId"));
        FarmAccess.Scope scope = access.scope();
        return repo.findByPoDateBetween(Dates.from(from), Dates.to(to), sort).stream()
                .filter(p -> scope.allows(p.getFarm().getFarmId()))
                .filter(p -> farmId == null || farmId.equals(p.getFarm().getFarmId()))
                .filter(p -> supplierId == null || supplierId.equals(p.getSupplier().getSupplierId()))
                .filter(p -> status == null || status.equalsIgnoreCase(p.getStatus()))
                .map(FeedPoDto.Response::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public FeedPoDto.Response findById(Long id) {
        return FeedPoDto.Response.from(get(id));
    }

    @Transactional
    public FeedPoDto.Response create(FeedPoDto.Request r) {
        FeedSupplier supplier = access.own(supplierRepo.findById(r.supplierId())
                .orElseThrow(() -> new ResourceNotFoundException("Supplier", r.supplierId())));
        Farm farm = access.own(farmRepo.findById(r.farmId())
                .orElseThrow(() -> new ResourceNotFoundException("Farm", r.farmId())));
        access.requireSameOwner(supplier, farm);
        FeedType ft = feedTypeRepo.findById(r.feedTypeId())
                .orElseThrow(() -> new ResourceNotFoundException("Feed type", r.feedTypeId()));
        checkDates(r);
        if ("CANCELLED".equals(r.status())) {
            throw new BusinessRuleException("A new purchase order cannot be created as CANCELLED.");
        }

        boolean generate = r.poNumber() == null || r.poNumber().isBlank();
        String number = generate ? "TMP-" + UUID.randomUUID().toString().substring(0, 20) : Rules.code(r.poNumber());
        if (!generate && repo.existsByPoNumber(number)) {
            throw new ConflictException("PO number '" + number + "' already exists.");
        }

        FeedPo p = new FeedPo();
        p.setPoNumber(number);
        p.setSupplier(supplier);
        p.setFarm(farm);
        p.setFeedType(ft);
        p.setReceivedQtyKg(java.math.BigDecimal.ZERO);
        p.setStatus(r.status() != null ? r.status() : "CREATED");
        apply(p, r);
        FeedPo saved = repo.saveAndFlush(p);
        if (generate) {
            saved.setPoNumber(String.format("PO-%d-%05d", LocalDate.now().getYear(), saved.getPoId()));
            repo.flush();
        }
        return FeedPoDto.Response.from(saved);
    }

    @Transactional
    public FeedPoDto.Response update(Long id, FeedPoDto.Request r) {
        FeedPo p = get(id);
        if (!EDITABLE.contains(p.getStatus())) {
            throw new BusinessRuleException("A purchase order in status " + p.getStatus() + " cannot be modified.");
        }
        checkDates(r);
        // A purchase order keeps its original supplier/farm link untouched (it may predate a farm transfer, when the
        // supplier belonged to the previous owner). Only a CHANGED supplier or farm must be owned by the caller
        // and by the same Farm Manager as each other.
        boolean linksUnchanged = p.getSupplier().getSupplierId().equals(r.supplierId())
                && p.getFarm().getFarmId().equals(r.farmId());
        if (!linksUnchanged) {
            FeedSupplier supplier = access.own(supplierRepo.findById(r.supplierId())
                    .orElseThrow(() -> new ResourceNotFoundException("Supplier", r.supplierId())));
            Farm farm = access.own(farmRepo.findById(r.farmId())
                    .orElseThrow(() -> new ResourceNotFoundException("Farm", r.farmId())));
            access.requireSameOwner(supplier, farm);
            p.setSupplier(supplier);
            p.setFarm(farm);
        }
        p.setFeedType(feedTypeRepo.findById(r.feedTypeId())
                .orElseThrow(() -> new ResourceNotFoundException("Feed type", r.feedTypeId())));

        if (r.poNumber() != null && !r.poNumber().isBlank()) {
            String number = Rules.code(r.poNumber());
            if (repo.existsByPoNumberAndPoIdNot(number, id)) {
                throw new ConflictException("PO number '" + number + "' already exists.");
            }
            p.setPoNumber(number);
        }
        if (r.status() != null) {
            p.setStatus(r.status());
        }
        apply(p, r);
        return FeedPoDto.Response.from(repo.saveAndFlush(p));
    }

    @Transactional
    public void delete(Long id) {
        FeedPo p = get(id);
        if (!DELETABLE.contains(p.getStatus())) {
            throw new BusinessRuleException("Only purchase orders in status CREATED or CANCELLED can be deleted; "
                    + "this one is " + p.getStatus() + ". Cancel it instead.");
        }
        repo.delete(p);
        repo.flush();
    }

    private FeedPo get(Long id) {
        FeedPo p = repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Purchase order", id));
        access.requireFarmId(p.getFarm().getFarmId(), "Purchase order", id);
        return p;
    }

    private void checkDates(FeedPoDto.Request r) {
        if (r.expectedDate() != null && r.expectedDate().isBefore(r.poDate())) {
            throw new BusinessRuleException("Expected date cannot be before the PO date.");
        }
    }

    private void apply(FeedPo p, FeedPoDto.Request r) {
        p.setQuantityKg(r.quantityKg());
        p.setUnitPrice(r.unitPrice());
        p.setPoDate(r.poDate());
        p.setExpectedDate(r.expectedDate());
    }
}

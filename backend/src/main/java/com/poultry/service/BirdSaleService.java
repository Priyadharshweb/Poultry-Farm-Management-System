package com.poultry.service;

import com.poultry.security.FarmAccess;
import com.poultry.dto.BirdSaleDto;
import com.poultry.entity.BirdSale;
import com.poultry.entity.Flock;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.BirdSaleRepository;
import com.poultry.repository.FlockRepository;
import com.poultry.util.Dates;
import com.poultry.util.Rules;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Sales lock the flock row and reduce FLOCKS.current_count in the same transaction. */
@Service
@RequiredArgsConstructor
public class BirdSaleService {

    private final BirdSaleRepository repo;
    private final FlockRepository flockRepo;
    private final FarmAccess access;

    @Transactional(readOnly = true)
    public List<BirdSaleDto.Response> findAll(Long flockId, LocalDate from, LocalDate to) {
        Sort sort = Sort.by(Sort.Direction.DESC, "saleDate").and(Sort.by("saleId"));
        List<BirdSale> list = flockId == null
                ? repo.findBySaleDateBetween(Dates.from(from), Dates.to(to), sort)
                : repo.findByFlock_FlockIdAndSaleDateBetween(flockId, Dates.from(from), Dates.to(to), sort);
        FarmAccess.Scope scope = access.scope();
        return list.stream()
                .filter(s -> scope.allows(FarmAccess.farmIdOf(s.getFlock())))
                .map(BirdSaleDto.Response::from).toList();
    }

    @Transactional(readOnly = true)
    public BirdSaleDto.Response findById(Long id) {
        return BirdSaleDto.Response.from(get(id));
    }

    @Transactional
    public BirdSaleDto.Response create(BirdSaleDto.Request r) {
        Flock flock = access.own(flockRepo.findByIdForUpdate(r.flockId())
                .orElseThrow(() -> new ResourceNotFoundException("Flock", r.flockId())));
        Rules.requireActive(flock);
        Rules.checkRecordDate(r.saleDate(), flock, "Sale");
        if (r.quantity() > flock.getCurrentCount()) {
            throw new BusinessRuleException("Cannot sell " + r.quantity() + " birds; only "
                    + flock.getCurrentCount() + " are available in flock " + flock.getFlockCode() + ".");
        }
        boolean generate = r.invoiceNo() == null || r.invoiceNo().isBlank();
        String invoice = generate ? "TMP-" + UUID.randomUUID().toString().substring(0, 20) : Rules.code(r.invoiceNo());
        if (!generate && repo.existsByInvoiceNo(invoice)) {
            throw new ConflictException("Invoice number '" + invoice + "' already exists.");
        }

        flock.setCurrentCount(flock.getCurrentCount() - r.quantity());

        BirdSale s = new BirdSale();
        s.setFlock(flock);
        s.setInvoiceNo(invoice);
        apply(s, r);
        BirdSale saved = repo.saveAndFlush(s);
        if (generate) {
            saved.setInvoiceNo(String.format("BS-%d-%05d", LocalDate.now().getYear(), saved.getSaleId()));
            repo.flush();
        }
        return BirdSaleDto.Response.from(saved);
    }

    @Transactional
    public BirdSaleDto.Response update(Long id, BirdSaleDto.Request r) {
        BirdSale s = get(id);
        if (!s.getFlock().getFlockId().equals(r.flockId())) {
            throw new BusinessRuleException("The flock of a sale cannot be changed. Delete and re-create it.");
        }
        Flock flock = flockRepo.findByIdForUpdate(r.flockId())
                .orElseThrow(() -> new ResourceNotFoundException("Flock", r.flockId()));
        Rules.checkRecordDate(r.saleDate(), flock, "Sale");

        if (r.invoiceNo() != null && !r.invoiceNo().isBlank()) {
            String invoice = Rules.code(r.invoiceNo());
            if (repo.existsByInvoiceNoAndSaleIdNot(invoice, id)) {
                throw new ConflictException("Invoice number '" + invoice + "' already exists.");
            }
            s.setInvoiceNo(invoice);
        }
        int delta = r.quantity() - s.getQuantity();              // + = selling more birds
        if (delta > flock.getCurrentCount()) {
            throw new BusinessRuleException("Cannot increase the sale by " + delta + " birds; only "
                    + flock.getCurrentCount() + " are available in flock " + flock.getFlockCode() + ".");
        }
        flock.setCurrentCount(flock.getCurrentCount() - delta);
        apply(s, r);
        return BirdSaleDto.Response.from(repo.saveAndFlush(s));
    }

    @Transactional
    public void delete(Long id) {
        BirdSale s = get(id);
        Flock flock = flockRepo.findByIdForUpdate(s.getFlock().getFlockId())
                .orElseThrow(() -> new ResourceNotFoundException("Flock", s.getFlock().getFlockId()));
        flock.setCurrentCount(flock.getCurrentCount() + s.getQuantity());    // birds restored
        repo.delete(s);
        repo.flush();
    }

    private BirdSale get(Long id) {
        BirdSale s = repo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Bird sale", id));
        access.requireFarmId(FarmAccess.farmIdOf(s.getFlock()), "Bird sale", id);
        return s;
    }

    private void apply(BirdSale s, BirdSaleDto.Request r) {
        s.setCustomerName(r.customerName().trim());
        s.setCustomerPhone(r.customerPhone());
        s.setCustomerAddress(r.customerAddress());
        s.setSaleDate(r.saleDate());
        s.setQuantity(r.quantity());
        s.setAvgWeightKg(r.avgWeightKg());
        s.setUnitPrice(r.unitPrice());
        s.setPaymentStatus(r.paymentStatus() != null ? r.paymentStatus() : "PENDING");
    }
}

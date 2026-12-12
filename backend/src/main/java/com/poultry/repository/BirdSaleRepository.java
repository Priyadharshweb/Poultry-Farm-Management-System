package com.poultry.repository;

import com.poultry.entity.BirdSale;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface BirdSaleRepository extends JpaRepository<BirdSale, Long> {
    List<BirdSale> findBySaleDateBetween(LocalDate from, LocalDate to, Sort sort);
    List<BirdSale> findByFlock_FlockIdAndSaleDateBetween(Long flockId, LocalDate from, LocalDate to, Sort sort);
    boolean existsByInvoiceNo(String invoiceNo);
    boolean existsByInvoiceNoAndSaleIdNot(String invoiceNo, Long saleId);
}

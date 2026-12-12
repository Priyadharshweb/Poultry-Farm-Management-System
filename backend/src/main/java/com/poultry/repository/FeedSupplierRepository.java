package com.poultry.repository;

import com.poultry.entity.FeedSupplier;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeedSupplierRepository extends JpaRepository<FeedSupplier, Long> {
    boolean existsBySupplierCode(String supplierCode);

    boolean existsBySupplierCodeAndSupplierIdNot(String supplierCode, Long supplierId);
}

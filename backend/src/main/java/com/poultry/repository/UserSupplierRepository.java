package com.poultry.repository;

import com.poultry.entity.UserSupplier;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/** Read-only view of USER_SUPPLIERS (supplier ownership). */
public interface UserSupplierRepository extends Repository<UserSupplier, Long> {

    @Query("select us.supplierId from UserSupplier us where us.userId = :userId")
    List<Long> findSupplierIdsByUserId(@Param("userId") Long userId);

    @Query("select us.userId from UserSupplier us where us.supplierId = :supplierId")
    Optional<Long> findOwnerId(@Param("supplierId") Long supplierId);

    boolean existsBySupplierIdAndUserId(Long supplierId, Long userId);

    @Query("select us from UserSupplier us")
    List<UserSupplier> findAllLinks();

    /** Plain INSERT: fails with a unique-key error if the supplier already has an owner (one owner per supplier). */
    @Modifying
    @Query(value = "INSERT INTO user_suppliers (supplier_id, user_id) VALUES (:supplierId, :userId)", nativeQuery = true)
    int insertOwner(@Param("supplierId") Long supplierId, @Param("userId") Long userId);
}

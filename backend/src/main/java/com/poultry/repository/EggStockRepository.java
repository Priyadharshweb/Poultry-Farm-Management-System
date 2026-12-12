package com.poultry.repository;

import com.poultry.entity.EggStock;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface EggStockRepository extends JpaRepository<EggStock, Long> {

    /** Uses only FK columns of EGG_STOCK (no join) so Oracle accepts SELECT ... FOR UPDATE. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from EggStock s where s.farm.farmId = :farmId and s.grade.gradeId = :gradeId")
    Optional<EggStock> findForUpdate(@Param("farmId") Long farmId, @Param("gradeId") Long gradeId);
}

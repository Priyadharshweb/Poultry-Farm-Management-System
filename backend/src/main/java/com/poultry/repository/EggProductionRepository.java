package com.poultry.repository;

import com.poultry.entity.EggProduction;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface EggProductionRepository extends JpaRepository<EggProduction, Long> {
    List<EggProduction> findByProductionDateBetween(LocalDate from, LocalDate to, Sort sort);
    List<EggProduction> findByFlock_FlockIdAndProductionDateBetween(Long flockId, LocalDate from, LocalDate to, Sort sort);
    boolean existsByFlock_FlockIdAndProductionDate(Long flockId, LocalDate date);
    boolean existsByFlock_FlockIdAndProductionDateAndProductionIdNot(Long flockId, LocalDate date, Long id);
}

package com.poultry.repository;

import com.poultry.entity.MortalityLog;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface MortalityLogRepository extends JpaRepository<MortalityLog, Long> {
    List<MortalityLog> findByLogDateBetween(LocalDate from, LocalDate to, Sort sort);
    List<MortalityLog> findByFlock_FlockIdAndLogDateBetween(Long flockId, LocalDate from, LocalDate to, Sort sort);
    boolean existsByFlock_FlockIdAndLogDate(Long flockId, LocalDate date);
    boolean existsByFlock_FlockIdAndLogDateAndMortalityIdNot(Long flockId, LocalDate date, Long mortalityId);
}

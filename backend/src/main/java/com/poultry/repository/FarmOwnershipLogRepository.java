package com.poultry.repository;

import com.poultry.entity.FarmOwnershipLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FarmOwnershipLogRepository extends JpaRepository<FarmOwnershipLog, Long> {
    List<FarmOwnershipLog> findByFarmIdOrderByLogIdDesc(Long farmId);
}

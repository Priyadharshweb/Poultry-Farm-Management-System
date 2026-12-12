package com.poultry.repository;

import com.poultry.entity.Farm;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FarmRepository extends JpaRepository<Farm, Long> {
    boolean existsByFarmCode(String farmCode);
    boolean existsByFarmCodeAndFarmIdNot(String farmCode, Long farmId);
}

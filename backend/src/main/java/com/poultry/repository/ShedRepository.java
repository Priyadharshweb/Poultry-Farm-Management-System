package com.poultry.repository;

import com.poultry.entity.Shed;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ShedRepository extends JpaRepository<Shed, Long> {
    List<Shed> findByFarm_FarmId(Long farmId, Sort sort);
    boolean existsByFarm_FarmIdAndShedCode(Long farmId, String shedCode);
    boolean existsByFarm_FarmIdAndShedCodeAndShedIdNot(Long farmId, String shedCode, Long shedId);
}

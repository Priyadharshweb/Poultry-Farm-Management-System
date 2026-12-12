package com.poultry.repository;

import com.poultry.entity.EggGrade;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EggGradeRepository extends JpaRepository<EggGrade, Long> {
    Optional<EggGrade> findByGradeCode(String gradeCode);
    boolean existsByGradeCode(String gradeCode);
    boolean existsByGradeCodeAndGradeIdNot(String gradeCode, Long gradeId);
}

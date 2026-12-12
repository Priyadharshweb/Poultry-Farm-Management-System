package com.poultry.repository;

import com.poultry.entity.Vaccination;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface VaccinationRepository extends JpaRepository<Vaccination, Long> {
    List<Vaccination> findByFlock_FlockId(Long flockId, Sort sort);
    List<Vaccination> findByStatusAndDueDateBetween(String status, LocalDate from, LocalDate to, Sort sort);
    List<Vaccination> findByStatusAndDueDateBefore(String status, LocalDate date, Sort sort);
    boolean existsByFlock_FlockIdAndVaccineNameAndDueDate(Long flockId, String vaccineName, LocalDate dueDate);
    boolean existsByFlock_FlockIdAndVaccineNameAndDueDateAndVaccinationIdNot(Long flockId, String vaccineName,
                                                                             LocalDate dueDate, Long id);
}

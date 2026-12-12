package com.poultry.dto;

import com.poultry.entity.Vaccination;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

public final class VaccinationDto {
    private VaccinationDto() {}

    public record Request(
            @NotNull Long flockId,
            @NotBlank @Size(max = 100) String vaccineName,
            @Size(max = 100) String diseaseTarget,
            @Size(max = 30) String method,
            @NotNull LocalDate dueDate,
            @PastOrPresent LocalDate administeredDate,
            @Min(1) @Max(10000000) Integer birdsVaccinated,
            @Pattern(regexp = "SCHEDULED|COMPLETED|MISSED|CANCELLED",
                    message = "status must be SCHEDULED, COMPLETED, MISSED or CANCELLED") String status,
            LocalDate nextDueDate,
            @Size(max = 250) String remarks) {
    }

    public record Response(Long id, Long flockId, String flockCode, String shedName,
                           String vaccineName, String diseaseTarget, String method,
                           LocalDate dueDate, LocalDate administeredDate, Integer birdsVaccinated,
                           String status, LocalDate nextDueDate, String remarks,
                           boolean overdue, long daysToDue) {
        public static Response from(Vaccination v) {
            LocalDate today = LocalDate.now();
            boolean overdue = "SCHEDULED".equals(v.getStatus()) && v.getDueDate().isBefore(today);
            return new Response(v.getVaccinationId(), v.getFlock().getFlockId(), v.getFlock().getFlockCode(),
                    v.getFlock().getShed().getShedName(), v.getVaccineName(), v.getDiseaseTarget(),
                    v.getMethod(), v.getDueDate(), v.getAdministeredDate(), v.getBirdsVaccinated(),
                    v.getStatus(), v.getNextDueDate(), v.getRemarks(), overdue,
                    ChronoUnit.DAYS.between(today, v.getDueDate()));
        }
    }
}

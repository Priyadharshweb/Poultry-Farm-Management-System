package com.poultry.dto;

import com.poultry.entity.Flock;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

public final class FlockDto {
    private FlockDto() {}

    public record Request(
            @NotBlank @Size(max = 30) String flockCode,
            @NotBlank @Size(max = 100) String flockName,
            @NotNull Long shedId,
            @NotNull Long breedId,
            @NotBlank @Pattern(regexp = "LAYER|BROILER", message = "birdType must be LAYER or BROILER") String birdType,
            @NotNull @Min(1) @Max(10000000) Integer initialCount,
            @DecimalMin("0.001") @Digits(integer = 3, fraction = 3) BigDecimal chickWeightKg,
            @NotNull @PastOrPresent LocalDate startDate,
            LocalDate endDate,
            @Pattern(regexp = "ACTIVE|COMPLETED|CULLED",
                    message = "status must be ACTIVE, COMPLETED or CULLED") String status) {
    }

    public record Response(Long id, String flockCode, String flockName,
                           Long farmId, String farmName, Long shedId, String shedName,
                           Long breedId, String breedName, String birdType,
                           Integer initialCount, Integer currentCount, BigDecimal chickWeightKg,
                           LocalDate startDate, LocalDate endDate, String status,
                           long ageDays, BigDecimal mortalityPct) {
        public static Response from(Flock f) {
            LocalDate until = f.getEndDate() != null ? f.getEndDate() : LocalDate.now();
            long age = ChronoUnit.DAYS.between(f.getStartDate(), until);
            // Birds no longer in the flock (dead + sold) as % of initial.  Pure mortality % is
            // calculated from MORTALITY_LOG in Phase 5 (PL/SQL).
            BigDecimal removedPct = BigDecimal.valueOf(f.getInitialCount() - f.getCurrentCount())
                    .multiply(BigDecimal.valueOf(100))
                    .divide(BigDecimal.valueOf(f.getInitialCount()), 2, java.math.RoundingMode.HALF_UP);
            return new Response(f.getFlockId(), f.getFlockCode(), f.getFlockName(),
                    f.getShed().getFarm().getFarmId(), f.getShed().getFarm().getFarmName(),
                    f.getShed().getShedId(), f.getShed().getShedName(),
                    f.getBreed().getBreedId(), f.getBreed().getBreedName(), f.getBirdType(),
                    f.getInitialCount(), f.getCurrentCount(), f.getChickWeightKg(),
                    f.getStartDate(), f.getEndDate(), f.getStatus(), age, removedPct);
        }
    }
}

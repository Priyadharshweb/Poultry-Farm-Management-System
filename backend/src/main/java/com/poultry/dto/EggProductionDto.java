package com.poultry.dto;

import com.poultry.entity.EggProduction;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;

public final class EggProductionDto {
    private EggProductionDto() {}

    public record Request(
            @NotNull Long flockId,
            @NotNull @PastOrPresent LocalDate productionDate,
            /** Optional. If supplied it must equal gradeA + gradeB + gradeC + damagedEggs. */
            @Min(0) @Max(100000000) Integer totalEggs,
            @Min(0) @Max(100000000) Integer gradeA,
            @Min(0) @Max(100000000) Integer gradeB,
            @Min(0) @Max(100000000) Integer gradeC,
            @Min(0) @Max(100000000) Integer damagedEggs) {
    }

    public record Response(Long id, Long flockId, String flockCode, String shedName, String farmName,
                           LocalDate productionDate, Integer totalEggs, Integer gradeA, Integer gradeB,
                           Integer gradeC, Integer damagedEggs, Integer birdsOnDate,
                           BigDecimal productionPct, BigDecimal breedStandardPct) {
        public static Response from(EggProduction p) {
            BigDecimal pct = BigDecimal.valueOf(p.getTotalEggs()).multiply(BigDecimal.valueOf(100))
                    .divide(BigDecimal.valueOf(p.getBirdsOnDate()), 2, RoundingMode.HALF_UP);
            return new Response(p.getProductionId(), p.getFlock().getFlockId(), p.getFlock().getFlockCode(),
                    p.getFlock().getShed().getShedName(), p.getFlock().getShed().getFarm().getFarmName(),
                    p.getProductionDate(), p.getTotalEggs(), p.getGradeA(), p.getGradeB(), p.getGradeC(),
                    p.getDamagedEggs(), p.getBirdsOnDate(), pct,
                    p.getFlock().getBreed().getStdEggProductionPct());
        }
    }
}

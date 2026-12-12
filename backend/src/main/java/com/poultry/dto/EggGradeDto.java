package com.poultry.dto;

import com.poultry.entity.EggGrade;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public final class EggGradeDto {
    private EggGradeDto() {}

    public record Request(
            @NotBlank @Size(max = 10) String gradeCode,
            @Size(max = 100) String description,
            @DecimalMin("0.0") @Digits(integer = 4, fraction = 1) BigDecimal minWeightG,
            @DecimalMin("0.0") @Digits(integer = 4, fraction = 1) BigDecimal maxWeightG,
            @NotNull @DecimalMin("0.0") @Digits(integer = 6, fraction = 2) BigDecimal pricePerEgg,
            Boolean sellable) {
    }

    public record Response(Long id, String gradeCode, String description, BigDecimal minWeightG,
                           BigDecimal maxWeightG, BigDecimal pricePerEgg, boolean sellable) {
        public static Response from(EggGrade g) {
            return new Response(g.getGradeId(), g.getGradeCode(), g.getDescription(), g.getMinWeightG(),
                    g.getMaxWeightG(), g.getPricePerEgg(), g.getSellable() != null && g.getSellable() == 1);
        }
    }
}

package com.poultry.dto;

import com.poultry.entity.Breed;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public final class BreedDto {
    private BreedDto() {}

    public record Request(
            @NotBlank @Size(max = 80) String breedName,
            @NotBlank @Pattern(regexp = "LAYER|BROILER", message = "birdType must be LAYER or BROILER") String birdType,
            @DecimalMin("0.0") @DecimalMax("100.0") @Digits(integer = 3, fraction = 2) BigDecimal stdEggProductionPct,
            @DecimalMin("0.0") @Digits(integer = 3, fraction = 2) BigDecimal stdFcr,
            @DecimalMin("0.0") @DecimalMax("100.0") @Digits(integer = 3, fraction = 2) BigDecimal stdWeeklyMortalityPct,
            @Size(max = 300) String description,
            @Pattern(regexp = "ACTIVE|INACTIVE", message = "status must be ACTIVE or INACTIVE") String status) {
    }

    public record Response(Long id, String breedName, String birdType, BigDecimal stdEggProductionPct,
                           BigDecimal stdFcr, BigDecimal stdWeeklyMortalityPct, String description, String status) {
        public static Response from(Breed b) {
            return new Response(b.getBreedId(), b.getBreedName(), b.getBirdType(), b.getStdEggProductionPct(),
                    b.getStdFcr(), b.getStdWeeklyMortalityPct(), b.getDescription(), b.getStatus());
        }
    }
}

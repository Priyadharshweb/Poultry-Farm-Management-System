package com.poultry.dto;

import com.poultry.entity.FeedType;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public final class FeedTypeDto {
    private FeedTypeDto() {}

    public record Request(
            @NotBlank @Size(max = 20) String feedCode,
            @NotBlank @Size(max = 100) String feedName,
            @NotBlank @Pattern(regexp = "LAYER|BROILER", message = "birdType must be LAYER or BROILER") String birdType,
            @NotBlank @Pattern(regexp = "STARTER|GROWER|FINISHER|PRE_LAYER|LAYER",
                    message = "stage must be STARTER, GROWER, FINISHER, PRE_LAYER or LAYER") String stage,
            @DecimalMin("0.0") @DecimalMax("100.0") @Digits(integer = 3, fraction = 1) BigDecimal proteinPct,
            @NotNull @DecimalMin("0.0") @Digits(integer = 8, fraction = 2) BigDecimal defaultCostPerKg,
            @Pattern(regexp = "ACTIVE|INACTIVE", message = "status must be ACTIVE or INACTIVE") String status) {
    }

    public record Response(Long id, String feedCode, String feedName, String birdType, String stage,
                           BigDecimal proteinPct, BigDecimal defaultCostPerKg, String status) {
        public static Response from(FeedType t) {
            return new Response(t.getFeedTypeId(), t.getFeedCode(), t.getFeedName(), t.getBirdType(),
                    t.getStage(), t.getProteinPct(), t.getDefaultCostPerKg(), t.getStatus());
        }
    }
}

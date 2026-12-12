package com.poultry.dto;

import com.poultry.entity.Shed;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public final class ShedDto {
    private ShedDto() {}

    public record Request(
            @NotNull Long farmId,
            @NotBlank @Size(max = 20) String shedCode,
            @NotBlank @Size(max = 100) String shedName,
            @NotBlank @Pattern(regexp = "LAYER|BROILER", message = "shedType must be LAYER or BROILER") String shedType,
            @NotNull @Min(1) @Max(99999999) Integer capacity,
            @DecimalMin("0.0") @Digits(integer = 8, fraction = 2) BigDecimal areaSqft,
            @Pattern(regexp = "ACTIVE|INACTIVE|MAINTENANCE",
                    message = "status must be ACTIVE, INACTIVE or MAINTENANCE") String status) {
    }

    public record Response(Long id, Long farmId, String farmName, String shedCode, String shedName,
                           String shedType, Integer capacity, BigDecimal areaSqft, String status) {
        public static Response from(Shed s) {
            return new Response(s.getShedId(), s.getFarm().getFarmId(), s.getFarm().getFarmName(),
                    s.getShedCode(), s.getShedName(), s.getShedType(), s.getCapacity(),
                    s.getAreaSqft(), s.getStatus());
        }
    }
}

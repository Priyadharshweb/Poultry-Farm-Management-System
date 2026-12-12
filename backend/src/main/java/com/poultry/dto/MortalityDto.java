package com.poultry.dto;

import com.poultry.entity.MortalityLog;
import jakarta.validation.constraints.*;

import java.time.LocalDate;

public final class MortalityDto {
    private MortalityDto() {}

    public record Request(
            @NotNull Long flockId,
            @NotNull @PastOrPresent LocalDate logDate,
            @NotNull @Min(1) @Max(10000000) Integer deadBirds,
            @Pattern(regexp = "DISEASE|HEAT_STRESS|INJURY|CULLING|PREDATOR|UNKNOWN|OTHER",
                    message = "reason must be DISEASE, HEAT_STRESS, INJURY, CULLING, PREDATOR, UNKNOWN or OTHER")
            String reason,
            @Size(max = 250) String remarks) {
    }

    public record Response(Long id, Long flockId, String flockCode, String shedName, LocalDate logDate,
                           Integer deadBirds, String reason, String remarks) {
        public static Response from(MortalityLog m) {
            return new Response(m.getMortalityId(), m.getFlock().getFlockId(), m.getFlock().getFlockCode(),
                    m.getFlock().getShed().getShedName(), m.getLogDate(), m.getDeadBirds(),
                    m.getReason(), m.getRemarks());
        }
    }
}

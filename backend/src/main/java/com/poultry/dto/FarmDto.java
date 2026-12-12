package com.poultry.dto;

import com.poultry.entity.Farm;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class FarmDto {
    private FarmDto() {}

    public record Request(
            @NotBlank @Size(max = 20) String farmCode,
            @NotBlank @Size(max = 100) String farmName,
            @Size(max = 200) String location,
            @Size(max = 60) String district,
            @Size(max = 60) String state,
            @Size(max = 100) String contactPerson,
            @Pattern(regexp = "^[0-9+\\- ]{7,20}$", message = "Invalid phone number") String contactPhone,
            @Pattern(regexp = "ACTIVE|INACTIVE", message = "status must be ACTIVE or INACTIVE") String status) {
    }

    public record Response(Long id, String farmCode, String farmName, String location, String district,
                           String state, String contactPerson, String contactPhone, String status) {
        public static Response from(Farm f) {
            return new Response(f.getFarmId(), f.getFarmCode(), f.getFarmName(), f.getLocation(),
                    f.getDistrict(), f.getState(), f.getContactPerson(), f.getContactPhone(), f.getStatus());
        }
    }
}

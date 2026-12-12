package com.poultry.dto;

import com.poultry.entity.FeedSupplier;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class SupplierDto {
    private SupplierDto() {}

    public record Request(
            @NotBlank @Size(max = 20) String supplierCode,
            @NotBlank @Size(max = 120) String supplierName,
            @Size(max = 100) String contactPerson,
            @Pattern(regexp = "^[0-9+\\- ]{7,20}$", message = "Invalid phone number") String phone,
            @Email @Size(max = 120) String email,
            @Size(max = 250) String address,
            @Size(max = 20) String gstNumber,
            @Pattern(regexp = "ACTIVE|INACTIVE", message = "status must be ACTIVE or INACTIVE") String status) {
    }

    public record Response(Long id, String supplierCode, String supplierName, String contactPerson,
                           String phone, String email, String address, String gstNumber, String status) {
        public static Response from(FeedSupplier s) {
            return new Response(s.getSupplierId(), s.getSupplierCode(), s.getSupplierName(),
                    s.getContactPerson(), s.getPhone(), s.getEmail(), s.getAddress(),
                    s.getGstNumber(), s.getStatus());
        }
    }
}

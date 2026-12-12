package com.poultry.dto;

import com.poultry.entity.BirdSale;
import com.poultry.util.Money;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public final class BirdSaleDto {
    private BirdSaleDto() {}

    public record Request(
            @NotNull Long flockId,
            /** Optional: generated as BS-yyyy-nnnnn when omitted. */
            @Size(max = 30) String invoiceNo,
            @NotBlank @Size(max = 120) String customerName,
            @Pattern(regexp = "^[0-9+\\- ]{7,20}$", message = "Invalid phone number") String customerPhone,
            @Size(max = 250) String customerAddress,
            @NotNull @PastOrPresent LocalDate saleDate,
            @NotNull @Min(1) @Max(10000000) Integer quantity,
            @DecimalMin("0.001") @Digits(integer = 3, fraction = 3) BigDecimal avgWeightKg,
            @NotNull @DecimalMin("0.0") @Digits(integer = 8, fraction = 2) BigDecimal unitPrice,
            @Pattern(regexp = "PENDING|PARTIAL|PAID",
                    message = "paymentStatus must be PENDING, PARTIAL or PAID") String paymentStatus) {
    }

    public record Response(Long id, String invoiceNo, Long flockId, String flockCode, String shedName,
                           String customerName, String customerPhone, String customerAddress,
                           LocalDate saleDate, Integer quantity, BigDecimal avgWeightKg,
                           BigDecimal unitPrice, BigDecimal totalAmount, String paymentStatus) {
        public static Response from(BirdSale s) {
            return new Response(s.getSaleId(), s.getInvoiceNo(), s.getFlock().getFlockId(),
                    s.getFlock().getFlockCode(), s.getFlock().getShed().getShedName(), s.getCustomerName(),
                    s.getCustomerPhone(), s.getCustomerAddress(), s.getSaleDate(), s.getQuantity(),
                    s.getAvgWeightKg(), s.getUnitPrice(),
                    Money.mult(BigDecimal.valueOf(s.getQuantity()), s.getUnitPrice()), s.getPaymentStatus());
        }
    }
}

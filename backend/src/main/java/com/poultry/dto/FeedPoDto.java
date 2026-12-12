package com.poultry.dto;

import com.poultry.entity.FeedPo;
import com.poultry.util.Money;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public final class FeedPoDto {
    private FeedPoDto() {}

    /**
     * Only CREATED, APPROVED and CANCELLED can be set through this API.
     * PARTIALLY_RECEIVED / RECEIVED / INVOICED / PAID are driven by the Goods Receipt,
     * Invoice and Payment steps of the Procure-to-Pay workflow (later phase).
     */
    public record Request(
            /** Optional: generated as PO-yyyy-nnnnn when omitted. */
            @Size(max = 30) String poNumber,
            @NotNull Long supplierId,
            @NotNull Long farmId,
            @NotNull Long feedTypeId,
            @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal quantityKg,
            @NotNull @DecimalMin("0.0") @Digits(integer = 8, fraction = 2) BigDecimal unitPrice,
            @NotNull LocalDate poDate,
            LocalDate expectedDate,
            @Pattern(regexp = "CREATED|APPROVED|CANCELLED",
                    message = "status must be CREATED, APPROVED or CANCELLED") String status) {
    }

    public record Response(Long id, String poNumber, Long supplierId, String supplierName,
                           Long farmId, String farmName, Long feedTypeId, String feedName,
                           BigDecimal quantityKg, BigDecimal unitPrice, BigDecimal totalAmount,
                           BigDecimal receivedQtyKg, LocalDate poDate, LocalDate expectedDate, String status) {
        public static Response from(FeedPo p) {
            return new Response(p.getPoId(), p.getPoNumber(), p.getSupplier().getSupplierId(),
                    p.getSupplier().getSupplierName(), p.getFarm().getFarmId(), p.getFarm().getFarmName(),
                    p.getFeedType().getFeedTypeId(), p.getFeedType().getFeedName(), p.getQuantityKg(),
                    p.getUnitPrice(), Money.mult(p.getQuantityKg(), p.getUnitPrice()), p.getReceivedQtyKg(),
                    p.getPoDate(), p.getExpectedDate(), p.getStatus());
        }
    }
}

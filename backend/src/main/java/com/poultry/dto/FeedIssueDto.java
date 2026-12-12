package com.poultry.dto;

import com.poultry.entity.FeedIssue;
import com.poultry.util.Money;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public final class FeedIssueDto {
    private FeedIssueDto() {}

    public record Request(
            @NotNull Long flockId,
            @NotNull Long feedTypeId,
            @NotNull @PastOrPresent LocalDate issueDate,
            @NotNull @DecimalMin("0.01") @Digits(integer = 8, fraction = 2) BigDecimal quantityKg,
            /** Optional: defaults to the feed type's default cost per kg. */
            @DecimalMin("0.0") @Digits(integer = 8, fraction = 2) BigDecimal costPerKg,
            @Size(max = 250) String remarks) {
    }

    public record Response(Long id, Long flockId, String flockCode, String shedName,
                           Long feedTypeId, String feedName, LocalDate issueDate,
                           BigDecimal quantityKg, BigDecimal costPerKg, BigDecimal totalCost, String remarks) {
        public static Response from(FeedIssue i) {
            return new Response(i.getIssueId(), i.getFlock().getFlockId(), i.getFlock().getFlockCode(),
                    i.getFlock().getShed().getShedName(), i.getFeedType().getFeedTypeId(),
                    i.getFeedType().getFeedName(), i.getIssueDate(), i.getQuantityKg(), i.getCostPerKg(),
                    Money.mult(i.getQuantityKg(), i.getCostPerKg()), i.getRemarks());
        }
    }
}

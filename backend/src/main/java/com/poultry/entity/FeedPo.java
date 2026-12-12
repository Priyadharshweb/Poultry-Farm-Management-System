package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/** total_amount is a VIRTUAL column in Oracle; it is computed in the DTO. */
@Entity
@Table(name = "FEED_POS")
@Getter @Setter @NoArgsConstructor
public class FeedPo extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "po_id")
    private Long poId;

    @Column(name = "po_number", nullable = false, length = 30)
    private String poNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supplier_id", nullable = false)
    private FeedSupplier supplier;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farm_id", nullable = false)
    private Farm farm;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "feed_type_id", nullable = false)
    private FeedType feedType;

    @Column(name = "quantity_kg", nullable = false, precision = 12, scale = 2)
    private BigDecimal quantityKg;

    @Column(name = "unit_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "received_qty_kg", nullable = false, precision = 12, scale = 2)
    private BigDecimal receivedQtyKg = BigDecimal.ZERO;

    @Column(name = "po_date", nullable = false)
    private LocalDate poDate;

    @Column(name = "expected_date")
    private LocalDate expectedDate;

    @Column(name = "status", nullable = false, length = 20)
    private String status = "CREATED";
}

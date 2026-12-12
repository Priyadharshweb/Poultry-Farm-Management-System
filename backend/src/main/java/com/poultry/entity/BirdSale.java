package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/** total_amount is a VIRTUAL column in Oracle; it is computed in the DTO. */
@Entity
@Table(name = "BIRD_SALES")
@Getter @Setter @NoArgsConstructor
public class BirdSale extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "sale_id")
    private Long saleId;

    @Column(name = "invoice_no", nullable = false, length = 30)
    private String invoiceNo;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "flock_id", nullable = false)
    private Flock flock;

    @Column(name = "customer_name", nullable = false, length = 120)
    private String customerName;

    @Column(name = "customer_phone", length = 20)
    private String customerPhone;

    @Column(name = "customer_address", length = 250)
    private String customerAddress;

    @Column(name = "sale_date", nullable = false)
    private LocalDate saleDate;

    @Column(name = "quantity", nullable = false)
    private Integer quantity;

    @Column(name = "avg_weight_kg", precision = 6, scale = 3)
    private BigDecimal avgWeightKg;

    @Column(name = "unit_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "payment_status", nullable = false, length = 10)
    private String paymentStatus = "PENDING";
}

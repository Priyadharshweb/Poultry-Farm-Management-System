package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/** total_cost is a VIRTUAL column in Oracle; it is computed in the DTO, not mapped here. */
@Entity
@Table(name = "FEED_ISSUES")
@Getter @Setter @NoArgsConstructor
public class FeedIssue extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "issue_id")
    private Long issueId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "flock_id", nullable = false)
    private Flock flock;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "feed_type_id", nullable = false)
    private FeedType feedType;

    @Column(name = "issue_date", nullable = false)
    private LocalDate issueDate;

    @Column(name = "quantity_kg", nullable = false, precision = 10, scale = 2)
    private BigDecimal quantityKg;

    @Column(name = "cost_per_kg", nullable = false, precision = 10, scale = 2)
    private BigDecimal costPerKg;

    @Column(name = "remarks", length = 250)
    private String remarks;
}

package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "FEED_TYPES")
@Getter @Setter @NoArgsConstructor
public class FeedType extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "feed_type_id")
    private Long feedTypeId;

    @Column(name = "feed_code", nullable = false, length = 20)
    private String feedCode;

    @Column(name = "feed_name", nullable = false, length = 100)
    private String feedName;

    @Column(name = "bird_type", nullable = false, length = 10)
    private String birdType;

    @Column(name = "stage", nullable = false, length = 15)
    private String stage;

    @Column(name = "protein_pct", precision = 4, scale = 1)
    private BigDecimal proteinPct;

    @Column(name = "default_cost_per_kg", nullable = false, precision = 10, scale = 2)
    private BigDecimal defaultCostPerKg;

    @Column(name = "status", nullable = false, length = 10)
    private String status = "ACTIVE";
}

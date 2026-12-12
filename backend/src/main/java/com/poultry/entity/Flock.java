package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "FLOCKS")
@Getter @Setter @NoArgsConstructor
public class Flock extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "flock_id")
    private Long flockId;

    @Column(name = "flock_code", nullable = false, length = 30)
    private String flockCode;

    @Column(name = "flock_name", nullable = false, length = 100)
    private String flockName;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "shed_id", nullable = false)
    private Shed shed;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "breed_id", nullable = false)
    private Breed breed;

    @Column(name = "bird_type", nullable = false, length = 10)
    private String birdType;

    @Column(name = "initial_count", nullable = false)
    private Integer initialCount;

    @Column(name = "current_count", nullable = false)
    private Integer currentCount;

    @Column(name = "chick_weight_kg", nullable = false, precision = 6, scale = 3)
    private BigDecimal chickWeightKg = new BigDecimal("0.040");

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "status", nullable = false, length = 10)
    private String status = "ACTIVE";
}

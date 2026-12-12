package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "BREEDS")
@Getter @Setter @NoArgsConstructor
public class Breed extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "breed_id")
    private Long breedId;

    @Column(name = "breed_name", nullable = false, length = 80)
    private String breedName;

    @Column(name = "bird_type", nullable = false, length = 10)
    private String birdType;

    @Column(name = "std_egg_production_pct", precision = 5, scale = 2)
    private BigDecimal stdEggProductionPct;

    @Column(name = "std_fcr", precision = 5, scale = 2)
    private BigDecimal stdFcr;

    @Column(name = "std_weekly_mortality_pct", nullable = false, precision = 5, scale = 2)
    private BigDecimal stdWeeklyMortalityPct = BigDecimal.ONE;

    @Column(name = "description", length = 300)
    private String description;

    @Column(name = "status", nullable = false, length = 10)
    private String status = "ACTIVE";
}

package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "EGG_PRODUCTION")
@Getter @Setter @NoArgsConstructor
public class EggProduction extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "production_id")
    private Long productionId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "flock_id", nullable = false)
    private Flock flock;

    @Column(name = "production_date", nullable = false)
    private LocalDate productionDate;

    @Column(name = "total_eggs", nullable = false)
    private Integer totalEggs;

    @Column(name = "grade_a", nullable = false)
    private Integer gradeA = 0;

    @Column(name = "grade_b", nullable = false)
    private Integer gradeB = 0;

    @Column(name = "grade_c", nullable = false)
    private Integer gradeC = 0;

    @Column(name = "damaged_eggs", nullable = false)
    private Integer damagedEggs = 0;

    /** Snapshot of live birds on the production date (used for hen-day %). */
    @Column(name = "birds_on_date", nullable = false)
    private Integer birdsOnDate;
}

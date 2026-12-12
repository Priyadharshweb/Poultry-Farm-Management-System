package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "MORTALITY_LOG")
@Getter @Setter @NoArgsConstructor
public class MortalityLog extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "mortality_id")
    private Long mortalityId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "flock_id", nullable = false)
    private Flock flock;

    @Column(name = "log_date", nullable = false)
    private LocalDate logDate;

    @Column(name = "dead_birds", nullable = false)
    private Integer deadBirds;

    @Column(name = "reason", nullable = false, length = 20)
    private String reason = "UNKNOWN";

    @Column(name = "remarks", length = 250)
    private String remarks;
}

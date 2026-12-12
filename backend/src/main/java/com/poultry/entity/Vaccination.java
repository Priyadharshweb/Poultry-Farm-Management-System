package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "VACCINATIONS")
@Getter @Setter @NoArgsConstructor
public class Vaccination extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "vaccination_id")
    private Long vaccinationId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "flock_id", nullable = false)
    private Flock flock;

    @Column(name = "vaccine_name", nullable = false, length = 100)
    private String vaccineName;

    @Column(name = "disease_target", length = 100)
    private String diseaseTarget;

    @Column(name = "method", length = 30)
    private String method;

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    @Column(name = "administered_date")
    private LocalDate administeredDate;

    @Column(name = "birds_vaccinated")
    private Integer birdsVaccinated;

    @Column(name = "status", nullable = false, length = 10)
    private String status = "SCHEDULED";

    @Column(name = "next_due_date")
    private LocalDate nextDueDate;

    @Column(name = "remarks", length = 250)
    private String remarks;
}

package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "FARMS")
@Getter @Setter @NoArgsConstructor
public class Farm extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "farm_id")
    private Long farmId;

    @Column(name = "farm_code", nullable = false, length = 20)
    private String farmCode;

    @Column(name = "farm_name", nullable = false, length = 100)
    private String farmName;

    @Column(name = "location", length = 200)
    private String location;

    @Column(name = "district", length = 60)
    private String district;

    @Column(name = "state", length = 60)
    private String state;

    @Column(name = "contact_person", length = 100)
    private String contactPerson;

    @Column(name = "contact_phone", length = 20)
    private String contactPhone;

    @Column(name = "status", nullable = false, length = 10)
    private String status = "ACTIVE";
}

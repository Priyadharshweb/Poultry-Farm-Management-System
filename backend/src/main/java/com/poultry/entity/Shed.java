package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "SHEDS")
@Getter @Setter @NoArgsConstructor
public class Shed extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "shed_id")
    private Long shedId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farm_id", nullable = false)
    private Farm farm;

    @Column(name = "shed_code", nullable = false, length = 20)
    private String shedCode;

    @Column(name = "shed_name", nullable = false, length = 100)
    private String shedName;

    @Column(name = "shed_type", nullable = false, length = 10)
    private String shedType;

    @Column(name = "capacity", nullable = false)
    private Integer capacity;

    @Column(name = "area_sqft", precision = 10, scale = 2)
    private BigDecimal areaSqft;

    @Column(name = "status", nullable = false, length = 12)
    private String status = "ACTIVE";
}

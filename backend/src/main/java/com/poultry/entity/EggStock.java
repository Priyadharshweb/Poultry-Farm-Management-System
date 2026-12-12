package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Sellable egg inventory per farm and grade. */
@Entity
@Table(name = "EGG_STOCK")
@Getter @Setter @NoArgsConstructor
public class EggStock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "egg_stock_id")
    private Long eggStockId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farm_id", nullable = false)
    private Farm farm;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "grade_id", nullable = false)
    private EggGrade grade;

    @Column(name = "quantity", nullable = false)
    private Long quantity = 0L;
}

package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/** EGG_GRADES has no created_at / updated_at columns, so it does not extend Auditable. */
@Entity
@Table(name = "EGG_GRADES")
@Getter @Setter @NoArgsConstructor
public class EggGrade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "grade_id")
    private Long gradeId;

    @Column(name = "grade_code", nullable = false, length = 10)
    private String gradeCode;

    @Column(name = "description", length = 100)
    private String description;

    @Column(name = "min_weight_g", precision = 5, scale = 1)
    private BigDecimal minWeightG;

    @Column(name = "max_weight_g", precision = 5, scale = 1)
    private BigDecimal maxWeightG;

    @Column(name = "price_per_egg", nullable = false, precision = 8, scale = 2)
    private BigDecimal pricePerEgg = BigDecimal.ZERO;

    /** NUMBER(1): 1 = sellable, 0 = not sellable (e.g. DAMAGED). */
    @Column(name = "is_sellable", nullable = false)
    private Integer sellable = 1;
}

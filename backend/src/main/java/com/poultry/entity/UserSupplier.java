package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/** Row of USER_SUPPLIERS: the owner of a feed supplier (one owner per supplier). Read-only from JPA, like UserFarm. */
@Entity
@Table(name = "USER_SUPPLIERS")
@Getter @NoArgsConstructor
public class UserSupplier {

    @Id
    @Column(name = "supplier_id")
    private Long supplierId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;
}

package com.poultry.entity;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import lombok.Getter;

import java.time.LocalDateTime;

/**
 * created_at / updated_at are filled by Oracle (column DEFAULT + the *_UPD trigger),
 * so they are read-only from JPA.
 */
@MappedSuperclass
@Getter
public abstract class Auditable {

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;
}

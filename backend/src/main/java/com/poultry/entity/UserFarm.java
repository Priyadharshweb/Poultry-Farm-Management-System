package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Row of USER_FARMS: the ONLY source of farm ownership. FARM_ID is the primary key, so a farm has exactly one owner;
 * a manager may own many farms. Read-only from JPA (no setters, repository exposes no save()): rows are inserted
 * with a plain INSERT, which can never silently "transfer" a farm the way a JPA merge would.
 */
@Entity
@Table(name = "USER_FARMS")
@Getter @NoArgsConstructor
public class UserFarm {

    @Id
    @Column(name = "farm_id")
    private Long farmId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;
}

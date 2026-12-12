package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * One row of FARM_OWNERSHIP_LOG: who gave a farm to whom, and who (an Admin) did it. Written in the SAME transaction
 * as the USER_FARMS change, so an ownership change is either fully recorded or not done at all.
 * Not related to ownership decisions: access is always decided from USER_FARMS only.
 */
@Entity
@Table(name = "FARM_OWNERSHIP_LOG")
@Getter @NoArgsConstructor
public class FarmOwnershipLog {

    public static final String ASSIGN = "ASSIGN";
    public static final String TRANSFER = "TRANSFER";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "log_id")
    private Long logId;

    @Column(name = "farm_id", nullable = false)
    private Long farmId;

    @Column(name = "action", nullable = false, length = 10)
    private String action;

    /** null for ASSIGN (the farm had no owner). */
    @Column(name = "from_user_id")
    private Long fromUserId;

    @Column(name = "to_user_id", nullable = false)
    private Long toUserId;

    @Column(name = "changed_by", nullable = false)
    private Long changedBy;

    @Column(name = "reason", length = 500)
    private String reason;

    @Column(name = "changed_at", insertable = false, updatable = false)
    private LocalDateTime changedAt;

    public FarmOwnershipLog(Long farmId, String action, Long fromUserId, Long toUserId, Long changedBy, String reason) {
        this.farmId = farmId;
        this.action = action;
        this.fromUserId = fromUserId;
        this.toUserId = toUserId;
        this.changedBy = changedBy;
        this.reason = reason;
    }
}

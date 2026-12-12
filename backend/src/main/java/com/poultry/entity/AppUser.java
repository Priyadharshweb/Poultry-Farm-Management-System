package com.poultry.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Row of the existing USERS table. USERS.FARM_ID and the USER_SHEDS table are deliberately NOT mapped:
 * farm ownership comes only from USER_FARMS.
 * created_at / updated_at are filled by Oracle (column DEFAULT + TRG_USERS_UPD).
 */
@Entity
@Table(name = "USERS")
@Getter @Setter @NoArgsConstructor
public class AppUser extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "username", nullable = false, length = 50)
    private String username;

    /** BCrypt hash only. Never returned by any API. */
    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;

    @Column(name = "email", nullable = false, length = 120)
    private String email;

    @Column(name = "phone", length = 20)
    private String phone;

    /** ADMIN | FARM_MANAGER | STAFF (CK_USERS_ROLE). */
    @Column(name = "role", nullable = false, length = 15)
    private String role;

    /** NUMBER(1): 1 = may sign in. Always 0 while approvalStatus is not APPROVED (CK_USERS_APPR_ENABLED). */
    @Column(name = "enabled", nullable = false)
    private Integer enabled = 0;

    @Column(name = "last_login_at")
    private LocalDateTime lastLoginAt;

    /** PENDING | APPROVED | REJECTED. */
    @Column(name = "approval_status", nullable = false, length = 10)
    private String approvalStatus = "PENDING";

    @Column(name = "approved_by")
    private Long approvedBy;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    @Column(name = "requested_farm_name", length = 100)
    private String requestedFarmName;

    public boolean canSignIn() {
        return enabled != null && enabled == 1 && "APPROVED".equals(approvalStatus);
    }
}

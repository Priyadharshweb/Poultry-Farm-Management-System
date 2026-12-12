package com.poultry.dto;

import com.poultry.entity.AppUser;
import com.poultry.entity.Farm;
import com.poultry.entity.FeedSupplier;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/** Shapes of /api/admin (ADMIN only). Password hashes are never included. */
public final class AdminDto {
    private AdminDto() {}

    public record UserRow(Long id, String username, String fullName, String email, String phone, String role,
                          boolean enabled, String approvalStatus, String requestedFarmName,
                          LocalDateTime createdAt, LocalDateTime approvedAt, long farmCount) {
        public static UserRow from(AppUser u, long farmCount) {
            return new UserRow(u.getUserId(), u.getUsername(), u.getFullName(), u.getEmail(), u.getPhone(), u.getRole(),
                    u.getEnabled() != null && u.getEnabled() == 1, u.getApprovalStatus(), u.getRequestedFarmName(),
                    u.getCreatedAt(), u.getApprovedAt(), farmCount);
        }
    }

    /** ownerId / ownerUsername / ownerName are null for a farm that has no owner yet. */
    public record FarmRow(Long id, String farmCode, String farmName, String status,
                          Long ownerId, String ownerUsername, String ownerName) {
        public static FarmRow of(Farm f, AppUser owner) {
            return new FarmRow(f.getFarmId(), f.getFarmCode(), f.getFarmName(), f.getStatus(),
                    owner == null ? null : owner.getUserId(),
                    owner == null ? null : owner.getUsername(),
                    owner == null ? null : owner.getFullName());
        }
    }

    public record AssignOwnerRequest(@NotNull Long userId) {
    }

    /**
     * Moves a farm that ALREADY has an owner to another approved Farm Manager.
     * expectedCurrentOwnerId must be the owner the Admin saw on screen: if the farm changed hands meanwhile the
     * request is refused (409) instead of silently overwriting someone else's change.
     */
    public record TransferRequest(@NotNull Long newOwnerId, @NotNull Long expectedCurrentOwnerId,
                                  @Size(max = 500) String reason) {
    }

    /** ownerId / ownerUsername / ownerName are null for a supplier that has no owner yet. */
    public record SupplierRow(Long id, String supplierCode, String supplierName, String status,
                              Long ownerId, String ownerUsername, String ownerName) {
        public static SupplierRow of(FeedSupplier s, AppUser owner) {
            return new SupplierRow(s.getSupplierId(), s.getSupplierCode(), s.getSupplierName(), s.getStatus(),
                    owner == null ? null : owner.getUserId(),
                    owner == null ? null : owner.getUsername(),
                    owner == null ? null : owner.getFullName());
        }
    }

    /** One entry of a farm's ownership history (newest first). fromUser* is null for the first assignment. */
    public record OwnershipEvent(Long id, String action, Long fromUserId, String fromUsername,
                                 Long toUserId, String toUsername, String changedByUsername,
                                 String reason, LocalDateTime changedAt) {
    }
}

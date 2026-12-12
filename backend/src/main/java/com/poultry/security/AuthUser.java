package com.poultry.security;

/** The authenticated caller, rebuilt from the USERS table on every request (never trusted from the token alone). */
public record AuthUser(Long id, String username, String fullName, String role) {

    public static final String ADMIN = "ADMIN";
    public static final String FARM_MANAGER = "FARM_MANAGER";

    public boolean isAdmin() {
        return ADMIN.equals(role);
    }

    public boolean isFarmManager() {
        return FARM_MANAGER.equals(role);
    }
}

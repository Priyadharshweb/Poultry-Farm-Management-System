package com.poultry.dto;

import com.poultry.entity.AppUser;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Request / response shapes of /api/auth. There is intentionally NO role field in any request. */
public final class AuthDto {
    private AuthDto() {}

    public record LoginRequest(
            @NotBlank @Size(max = 50) String username,
            @NotBlank @Size(max = 72) String password) {
    }

    public record SignupRequest(
            @NotBlank @Size(max = 100) String fullName,
            @NotBlank @Size(max = 100) String farmName,
            @NotBlank @Email @Size(max = 120) String email,
            @NotBlank @Pattern(regexp = "^[0-9+\\- ]{7,20}$", message = "Invalid phone number") String phone,
            @NotBlank @Pattern(regexp = "^[A-Za-z0-9._-]{3,50}$",
                    message = "Username must be 3-50 characters: letters, digits, dot, dash or underscore") String username,
            @NotBlank @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*[0-9]).{8,72}$",
                    message = "Password must be 8-72 characters and contain at least one letter and one digit") String password,
            @NotBlank String confirmPassword) {
    }

    public record UserInfo(Long id, String username, String fullName, String email, String phone, String role) {
        public static UserInfo from(AppUser u) {
            return new UserInfo(u.getUserId(), u.getUsername(), u.getFullName(), u.getEmail(), u.getPhone(), u.getRole());
        }
    }

    public record LoginResponse(String token, String tokenType, long expiresInSeconds, UserInfo user) {
    }

    /** Signup creates an automatically approved Farm Manager account. */
public record SignupResponse(String status, String message) {
}
}

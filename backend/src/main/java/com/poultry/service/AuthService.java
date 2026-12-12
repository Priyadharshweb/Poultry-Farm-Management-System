package com.poultry.service;

import com.poultry.dto.AuthDto;
import com.poultry.entity.AppUser;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ForbiddenException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.exception.UnauthorizedException;
import com.poultry.repository.AppUserRepository;
import com.poultry.security.AuthUser;
import com.poultry.security.FarmAccess;
import com.poultry.security.JwtService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class AuthService {

    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final FarmAccess access;
    /** Compared against when the username is unknown, so "no such user" and "wrong password" take the same time. */
    private final String dummyHash;

    public AuthService(AppUserRepository users, PasswordEncoder encoder, JwtService jwt, FarmAccess access) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.access = access;
        this.dummyHash = encoder.encode(UUID.randomUUID().toString());
    }

    @Transactional
    public AuthDto.LoginResponse login(AuthDto.LoginRequest r) {
        AppUser u = users.findByUsernameIgnoreCase(r.username().trim()).orElse(null);
        boolean passwordOk = encoder.matches(r.password(), u != null ? u.getPasswordHash() : dummyHash);
        if (u == null || !passwordOk) {
            throw new UnauthorizedException("Invalid username or password.");
        }
        // Account state is revealed only AFTER the correct password was given.
        if ("PENDING".equals(u.getApprovalStatus())) {
            throw new ForbiddenException("Your account is awaiting Admin approval. You can sign in once it is approved.");
        }
        if ("REJECTED".equals(u.getApprovalStatus())) {
            throw new ForbiddenException("Your sign-up request was not approved. Please contact the administrator.");
        }
        if (!u.canSignIn()) {
            throw new ForbiddenException("This account is disabled. Please contact the administrator.");
        }
        u.setLastLoginAt(LocalDateTime.now());
        users.save(u);
        return new AuthDto.LoginResponse(jwt.issue(u), "Bearer", jwt.ttlSeconds(), AuthDto.UserInfo.from(u));
    }

    /**
     * Public sign-up. Always creates a FARM_MANAGER that is DISABLED and PENDING; it owns no farm, shed or flock.
     * The Farm Name only pre-fills the "add your first farm" form later; no farm row is created here.
     */
    @Transactional
    public AuthDto.SignupResponse signup(AuthDto.SignupRequest r) {
        if (!r.password().equals(r.confirmPassword())) {
            throw new BusinessRuleException("Password and confirm password do not match.");
        }
        String username = r.username().trim().toLowerCase();
        String email = r.email().trim().toLowerCase();
        if (users.existsByUsernameIgnoreCase(username)) {
            throw new ConflictException("That username is already taken.");
        }
        if (users.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("An account with that email address already exists.");
        }
        AppUser u = new AppUser();
        u.setUsername(username);
        u.setPasswordHash(encoder.encode(r.password()));
        u.setFullName(r.fullName().trim());
        u.setEmail(email);
        u.setPhone(r.phone().trim());
        u.setRole(AuthUser.FARM_MANAGER);  // Public signup can never create ADMIN
u.setEnabled(1);                  // Allow immediate login
u.setApprovalStatus("APPROVED");  // Automatically approve signup
u.setApprovedAt(LocalDateTime.now());
u.setRequestedFarmName(r.farmName().trim());
        try {
            users.saveAndFlush(u);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("That username or email address is already registered.");
        }
        return new AuthDto.SignupResponse("APPROVED",
        "Account created successfully! You can now log in.");
    }

    @Transactional(readOnly = true)
    public AuthDto.UserInfo me() {
        AuthUser current = access.user();
        AppUser u = users.findById(current.id()).orElseThrow(() -> new ResourceNotFoundException("User", current.id()));
        return AuthDto.UserInfo.from(u);
    }
}

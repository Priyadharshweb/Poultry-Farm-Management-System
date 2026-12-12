package com.poultry.security;

import com.poultry.entity.AppUser;
import com.poultry.repository.AppUserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * OPTIONAL. Creates the first ADMIN account at startup, but only when ADMIN_USERNAME, ADMIN_PASSWORD and
 * ADMIN_EMAIL are all set AND no ADMIN exists yet. With those variables unset (the default) it does nothing.
 * The password is BCrypt-hashed; it is never logged or stored in plain text.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AdminBootstrap implements ApplicationRunner {

    private final AppUserRepository users;
    private final PasswordEncoder encoder;

    @Value("${app.bootstrap.admin-username:}") private String username;
    @Value("${app.bootstrap.admin-password:}") private String password;
    @Value("${app.bootstrap.admin-email:}") private String email;
    @Value("${app.bootstrap.admin-full-name:Administrator}") private String fullName;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (username.isBlank() || password.isBlank() || email.isBlank()) {
            return;
        }
        if (users.existsByRole(AuthUser.ADMIN)) {
            log.info("Admin bootstrap skipped: an ADMIN account already exists.");
            return;
        }
        if (password.length() < 8 || password.length() > 72) {
            log.error("Admin bootstrap skipped: ADMIN_PASSWORD must be 8-72 characters.");
            return;
        }
        String uname = username.trim().toLowerCase();
        String mail = email.trim().toLowerCase();
        if (users.existsByUsernameIgnoreCase(uname) || users.existsByEmailIgnoreCase(mail)) {
            log.error("Admin bootstrap skipped: that username or email is already used by another account.");
            return;
        }
        AppUser admin = new AppUser();
        admin.setUsername(uname);
        admin.setPasswordHash(encoder.encode(password));
        admin.setFullName(fullName.trim());
        admin.setEmail(mail);
        admin.setRole(AuthUser.ADMIN);
        admin.setEnabled(1);
        admin.setApprovalStatus("APPROVED");
        admin.setApprovedAt(LocalDateTime.now());
        users.saveAndFlush(admin);
        log.info("Admin bootstrap: created ADMIN account '{}'.", uname);
    }
}

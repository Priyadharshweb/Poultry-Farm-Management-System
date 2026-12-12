package com.poultry.service;

import com.poultry.dto.AuthDto;
import com.poultry.entity.AppUser;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ConflictException;
import com.poultry.exception.ForbiddenException;
import com.poultry.exception.UnauthorizedException;
import com.poultry.repository.AppUserRepository;
import com.poultry.security.FarmAccess;
import com.poultry.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthServiceTest {

    private AppUserRepository users;
    private PasswordEncoder encoder;
    private JwtService jwt;
    private AuthService service;

    @BeforeEach
    void setUp() {
        users = mock(AppUserRepository.class);
        encoder = new BCryptPasswordEncoder(4);          // low cost: fast tests, same format ($2a$)
        jwt = new JwtService("0123456789abcdef0123456789abcdef", 60);
        service = new AuthService(users, encoder, jwt, mock(FarmAccess.class));
    }

    private AuthDto.SignupRequest signup(String username, String email, String password, String confirm) {
        return new AuthDto.SignupRequest("New Farmer", "Green Acres", email, "9876543210", username, password, confirm);
    }

    private AppUser account(String status, int enabled, String role) {
        AppUser u = new AppUser();
        u.setUserId(5L);
        u.setUsername("manager1");
        u.setFullName("Farm Manager");
        u.setEmail("manager1@poultry.local");
        u.setRole(role);
        u.setEnabled(enabled);
        u.setApprovalStatus(status);
        u.setPasswordHash(encoder.encode("Priya@9210"));
        return u;
    }

    // ------------------------------------------------------------------ sign-up

    
@Test
void signupCreatesAnApprovedEnabledFarmManagerWithAHashedPassword() {
    AuthDto.SignupResponse response = service.signup(
            signup("NewFarmer", "New@Farm.com", "Passw0rdX", "Passw0rdX"));

    ArgumentCaptor<AppUser> saved = ArgumentCaptor.forClass(AppUser.class);
    verify(users).saveAndFlush(saved.capture());

    AppUser u = saved.getValue();

    assertEquals("FARM_MANAGER", u.getRole());
    assertNotEquals("ADMIN", u.getRole());

    // New signup is automatically approved and enabled
    assertEquals(1, u.getEnabled());
    assertEquals("APPROVED", u.getApprovalStatus());
    assertNotNull(u.getApprovedAt());

    // Verify account details
    assertEquals("newfarmer", u.getUsername());
    assertEquals("new@farm.com", u.getEmail());
    assertEquals("Green Acres", u.getRequestedFarmName());

    // Verify password is securely hashed
    assertTrue(u.getPasswordHash().startsWith("$2"));
    assertNotEquals("Passw0rdX", u.getPasswordHash());
    assertTrue(encoder.matches("Passw0rdX", u.getPasswordHash()));

    // Verify signup response
    assertEquals("APPROVED", response.status());
    assertTrue(response.message().toLowerCase().contains("log in"));
}


    @Test
    void signupRejectsMismatchedPasswords() {
        assertThrows(BusinessRuleException.class,
                () -> service.signup(signup("newfarmer", "a@b.com", "Passw0rdX", "Different1")));
        verify(users, never()).saveAndFlush(any());
    }

    @Test
    void signupRejectsDuplicateUsernameAndEmail() {
        when(users.existsByUsernameIgnoreCase("taken")).thenReturn(true);
        assertThrows(ConflictException.class, () -> service.signup(signup("Taken", "x@y.com", "Passw0rdX", "Passw0rdX")));
        when(users.existsByEmailIgnoreCase("dup@y.com")).thenReturn(true);
        assertThrows(ConflictException.class, () -> service.signup(signup("fresh", "dup@y.com", "Passw0rdX", "Passw0rdX")));
        verify(users, never()).saveAndFlush(any());
    }

    // ------------------------------------------------------------------ login

    @Test
    void approvedManagerCanSignInAndGetsAToken() {
        AppUser u = account("APPROVED", 1, "FARM_MANAGER");
        when(users.findByUsernameIgnoreCase("manager1")).thenReturn(Optional.of(u));

        AuthDto.LoginResponse r = service.login(new AuthDto.LoginRequest("manager1", "Priya@9210"));

        assertEquals("Bearer", r.tokenType());
        assertEquals(Optional.of(5L), jwt.parseUserId(r.token()));
        assertEquals("FARM_MANAGER", r.user().role());
        assertNotNull(u.getLastLoginAt());
    }

    @Test
    void wrongPasswordAndUnknownUserGiveTheSameAnswer() {
        when(users.findByUsernameIgnoreCase("manager1")).thenReturn(Optional.of(account("APPROVED", 1, "FARM_MANAGER")));
        UnauthorizedException wrong = assertThrows(UnauthorizedException.class,
                () -> service.login(new AuthDto.LoginRequest("manager1", "nope")));
        when(users.findByUsernameIgnoreCase("ghost")).thenReturn(Optional.empty());
        UnauthorizedException unknown = assertThrows(UnauthorizedException.class,
                () -> service.login(new AuthDto.LoginRequest("ghost", "nope")));
        assertEquals(wrong.getMessage(), unknown.getMessage());
    }

    @Test
    void pendingAccountCannotSignInEvenWithTheRightPassword() {
        when(users.findByUsernameIgnoreCase("manager1")).thenReturn(Optional.of(account("PENDING", 0, "FARM_MANAGER")));
        ForbiddenException ex = assertThrows(ForbiddenException.class,
                () -> service.login(new AuthDto.LoginRequest("manager1", "Priya@9210")));
        assertTrue(ex.getMessage().toLowerCase().contains("approval"));
    }

    @Test
    void pendingAccountWithAWrongPasswordLearnsNothingAboutItsState() {
        when(users.findByUsernameIgnoreCase("manager1")).thenReturn(Optional.of(account("PENDING", 0, "FARM_MANAGER")));
        assertThrows(UnauthorizedException.class, () -> service.login(new AuthDto.LoginRequest("manager1", "wrong")));
    }

    @Test
    void rejectedAndDisabledAccountsCannotSignIn() {
        when(users.findByUsernameIgnoreCase("manager1")).thenReturn(Optional.of(account("REJECTED", 0, "FARM_MANAGER")));
        assertThrows(ForbiddenException.class, () -> service.login(new AuthDto.LoginRequest("manager1", "Priya@9210")));
        when(users.findByUsernameIgnoreCase("manager1")).thenReturn(Optional.of(account("APPROVED", 0, "FARM_MANAGER")));
        assertThrows(ForbiddenException.class, () -> service.login(new AuthDto.LoginRequest("manager1", "Priya@9210")));
    }
}

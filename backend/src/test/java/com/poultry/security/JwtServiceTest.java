package com.poultry.security;

import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private static final String SECRET = "0123456789abcdef0123456789abcdef";

    @Test
    void issuedTokenRoundTripsToTheUserId() {
        JwtService jwt = new JwtService(SECRET, 60);
        String token = jwt.issue(42L, Instant.now());
        assertEquals(Optional.of(42L), jwt.parseUserId(token));
    }

    @Test
    void expiredTokenIsRejected() {
        JwtService jwt = new JwtService(SECRET, 60);
        String token = jwt.issue(42L, Instant.now().minus(Duration.ofHours(3)));
        assertTrue(jwt.parseUserId(token).isEmpty());
    }

    @Test
    void tokenSignedWithAnotherKeyIsRejected() {
        JwtService other = new JwtService("ffffffffffffffffffffffffffffffff", 60);
        String forged = other.issue(1L, Instant.now());
        assertTrue(new JwtService(SECRET, 60).parseUserId(forged).isEmpty());
    }

    @Test
    void garbageIsRejected() {
        JwtService jwt = new JwtService(SECRET, 60);
        assertTrue(jwt.parseUserId("not.a.jwt").isEmpty());
        assertTrue(jwt.parseUserId("").isEmpty());
    }

    @Test
    void shortSecretFailsFast() {
        assertThrows(IllegalStateException.class, () -> new JwtService("too-short", 60));
    }

    @Test
    void emptySecretGeneratesARandomKey() {
        JwtService jwt = new JwtService("", 60);
        assertEquals(Optional.of(7L), jwt.parseUserId(jwt.issue(7L, Instant.now())));
    }
}

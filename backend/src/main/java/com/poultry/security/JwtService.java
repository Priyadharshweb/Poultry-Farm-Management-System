package com.poultry.security;

import com.poultry.entity.AppUser;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Component;
import com.nimbusds.jose.jwk.source.ImmutableSecret;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/**
 * Issues and verifies signed login tokens (JWT, HS256). The token carries only the user id as its subject;
 * the role / enabled / approval state are always re-read from the database by JwtAuthFilter.
 */
@Slf4j
@Component
public class JwtService {

    static final String ISSUER = "https://poultry-farm-system.local";

    private final JwtEncoder encoder;
    private final JwtDecoder decoder;
    private final Duration ttl;

    public JwtService(@Value("${app.security.jwt-secret:}") String secret,
                      @Value("${app.security.jwt-ttl-minutes:480}") long ttlMinutes) {
        byte[] key;
        if (secret == null || secret.isBlank()) {
            key = new byte[32];
            new SecureRandom().nextBytes(key);
            log.warn("JWT_SECRET is not set: a random signing key was generated, so every login ends when the "
                    + "server restarts. Set JWT_SECRET (32+ characters) for stable sessions.");
        } else {
            key = secret.getBytes(StandardCharsets.UTF_8);
            if (key.length < 32) {
                throw new IllegalStateException("JWT_SECRET must be at least 32 characters long.");
            }
        }
        if (ttlMinutes < 1) {
            throw new IllegalStateException("JWT_TTL_MINUTES must be at least 1.");
        }
        SecretKey secretKey = new SecretKeySpec(key, "HmacSHA256");
        this.encoder = new NimbusJwtEncoder(new ImmutableSecret<>(secretKey));
        this.decoder = NimbusJwtDecoder.withSecretKey(secretKey).macAlgorithm(MacAlgorithm.HS256).build();
        this.ttl = Duration.ofMinutes(ttlMinutes);
    }

    public long ttlSeconds() {
        return ttl.toSeconds();
    }

    public String issue(AppUser user) {
        return issue(user.getUserId(), Instant.now());
    }

    String issue(Long userId, Instant now) {
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .subject(String.valueOf(userId))
                .issuedAt(now)
                .expiresAt(now.plus(ttl))
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    /** The user id inside a valid, unexpired, correctly signed token; empty for anything else. */
    public Optional<Long> parseUserId(String token) {
        try {
            Jwt jwt = decoder.decode(token);
            if (!ISSUER.equals(jwt.getIssuer() == null ? null : jwt.getIssuer().toString())) {
                return Optional.empty();
            }
            return Optional.of(Long.valueOf(jwt.getSubject()));
        } catch (JwtException | NumberFormatException ex) {
            return Optional.empty();
        }
    }
}

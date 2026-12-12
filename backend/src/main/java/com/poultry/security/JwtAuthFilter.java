package com.poultry.security;

import com.poultry.repository.AppUserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Reads "Authorization: Bearer <token>", verifies it, then loads the user from USERS and authenticates the request
 * only while the account is enabled AND approved. Role and status therefore always come from the database, so
 * disabling an account takes effect on its very next request. Anything invalid simply leaves the request
 * unauthenticated; the security chain then answers 401.
 * Not a Spring bean on purpose (it is created in SecurityConfig), so it is not also registered as a servlet filter.
 */
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwt;
    private final AppUserRepository users;

    public JwtAuthFilter(JwtService jwt, AppUserRepository users) {
        this.jwt = jwt;
        this.users = users;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.regionMatches(true, 0, "Bearer ", 0, 7)) {
            String token = header.substring(7).trim();
            jwt.parseUserId(token)
                    .flatMap(users::findById)
                    .filter(u -> u.canSignIn())
                    .ifPresent(u -> {
                        AuthUser principal = new AuthUser(u.getUserId(), u.getUsername(), u.getFullName(), u.getRole());
                        var auth = new UsernamePasswordAuthenticationToken(principal, null,
                                List.of(new SimpleGrantedAuthority("ROLE_" + u.getRole())));
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    });
        }
        chain.doFilter(request, response);
    }
}

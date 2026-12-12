package com.poultry.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import com.poultry.security.AuthUser;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/** Quick check that the app really is talking to your Oracle schema. */
@RestController
@RequestMapping("/api/health")
@RequiredArgsConstructor
@Tag(name = "Health")
public class HealthController {

    private final JdbcTemplate jdbc;

    /**
     * Public: only {"status":"UP"}. Signed-in Farm Managers additionally get counts of THEIR OWN farms / sheds / flocks;
     * only an Admin sees the database details and the global counts.
     */
    @GetMapping("/db")
    public Map<String, Object> db() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("status", "UP");
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof AuthUser user)) {
            return out;
        }
        if (user.isAdmin()) {
            out.put("schemaUser", jdbc.queryForObject("SELECT USER FROM dual", String.class));
            out.put("container", jdbc.queryForObject("SELECT SYS_CONTEXT('USERENV','CON_NAME') FROM dual", String.class));
            out.put("tables", jdbc.queryForObject("SELECT COUNT(*) FROM user_tables", Integer.class));
            out.put("farms", jdbc.queryForObject("SELECT COUNT(*) FROM farms", Integer.class));
            out.put("sheds", jdbc.queryForObject("SELECT COUNT(*) FROM sheds", Integer.class));
            out.put("flocks", jdbc.queryForObject("SELECT COUNT(*) FROM flocks", Integer.class));
        } else {
            out.put("farms", jdbc.queryForObject(
                    "SELECT COUNT(*) FROM user_farms WHERE user_id = ?", Integer.class, user.id()));
            out.put("sheds", jdbc.queryForObject(
                    "SELECT COUNT(*) FROM sheds s JOIN user_farms uf ON uf.farm_id = s.farm_id WHERE uf.user_id = ?",
                    Integer.class, user.id()));
            out.put("flocks", jdbc.queryForObject(
                    "SELECT COUNT(*) FROM flocks k JOIN sheds s ON s.shed_id = k.shed_id "
                            + "JOIN user_farms uf ON uf.farm_id = s.farm_id WHERE uf.user_id = ?",
                    Integer.class, user.id()));
        }
        return out;
    }
}

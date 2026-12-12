package com.poultry.service;

import com.poultry.security.FarmAccess;
import com.poultry.dto.PlsqlDto;
import com.poultry.entity.Flock;
import com.poultry.exception.BusinessRuleException;
import com.poultry.exception.ResourceNotFoundException;
import com.poultry.repository.FlockRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.CallableStatementCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.CallableStatement;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Calls the Phase 4 Oracle PL/SQL objects with plain JDBC CallableStatements (through the Spring JdbcTemplate
 * that already owns the connection pool and the current transaction):
 *   FEED_CONVERSION_RATIO (function) + FLOCK_FCR_DETAILS (procedure)
 *   GENERATE_WEEKLY_MORTALITY_ALERTS (procedure, REF CURSOR)
 *   UPCOMING_VACCINATIONS (procedure, REF CURSOR)
 * Dates are passed from the JVM's calendar, so "today" / "this week" follow the application server's local date
 * rather than the database server's clock.
 */
@Service
@RequiredArgsConstructor
public class PlsqlService {

    /** The business threshold from the requirements: weekly mortality strictly above 1 %. */
    static final BigDecimal MORTALITY_THRESHOLD_PCT = BigDecimal.ONE;

    /**
     * Same list the procedure returns (alerts of one week above the threshold, worst first), but read straight from
     * MORTALITY_ALERTS and limited to farms owned by the caller (USER_FARMS). It never writes anything.
     * Parameters: user id, week start, week end, threshold.
     */
    static final String STORED_ALERTS_SQL =
            "SELECT a.alert_id, a.flock_id, f.flock_code, f.flock_name, fm.farm_id, fm.farm_name, "
          + "       s.shed_id, s.shed_code, s.shed_name, a.period_start, a.period_end, a.starting_count, "
          + "       a.dead_birds, a.mortality_pct, a.threshold_pct, a.status "
          + "  FROM mortality_alerts a "
          + "  JOIN flocks f ON f.flock_id = a.flock_id "
          + "  JOIN sheds s ON s.shed_id = f.shed_id "
          + "  JOIN farms fm ON fm.farm_id = s.farm_id "
          + "  JOIN user_farms uf ON uf.farm_id = fm.farm_id "
          + " WHERE uf.user_id = ? "
          + "   AND a.period_start = ? AND a.period_end = ? "
          + "   AND a.dead_birds * 100 > ? * a.starting_count "
          + " ORDER BY a.mortality_pct DESC, f.flock_code";

    private static final int ORA_FLOCK_NOT_FOUND = 20001;
    private static final int ORA_FCR_DATA_FIRST = 20002;   // 20002..20004 = data unavailable (expected states)
    private static final int ORA_FCR_DATA_LAST = 20004;
    private static final int ORA_BAD_ARGUMENT_FIRST = 20011;
    private static final int ORA_BAD_ARGUMENT_LAST = 20021;

    private final JdbcTemplate jdbc;
    private final FlockRepository flockRepo;
    private final FarmAccess access;

    // ------------------------------------------------------------------ A. FCR

    @Transactional(readOnly = true)
    public PlsqlDto.FcrResponse fcr(Long flockId) {
        // ownership is checked BEFORE any PL/SQL call, so another manager's flock is a plain 404
        Flock flock = access.own(flockRepo.findById(flockId)
                .orElseThrow(() -> new ResourceNotFoundException("Flock", flockId)));

        BigDecimal fcr = null;
        try {
            fcr = callFcrFunction(flockId);
        } catch (DataAccessException ex) {
            SQLException sql = sqlCause(ex);
            int code = sql == null ? 0 : sql.getErrorCode();
            if (code == ORA_FLOCK_NOT_FOUND) {                       // deleted between the two calls
                throw new ResourceNotFoundException("Flock", flockId);
            }
            if (code < ORA_FCR_DATA_FIRST || code > ORA_FCR_DATA_LAST) {
                throw ex;                                            // a real database problem -> 500
            }
            // 20002..20004: required data is missing. Not a failure: the details call below explains it.
        }

        FcrDetails d = callFcrDetails(flockId);
        if ("FLOCK_NOT_FOUND".equals(d.status())) {
            throw new ResourceNotFoundException("Flock", flockId);
        }
        BigDecimal standard = flock.getBreed() != null ? flock.getBreed().getStdFcr() : null;
        String breedName = flock.getBreed() != null ? flock.getBreed().getBreedName() : null;
        return new PlsqlDto.FcrResponse(flock.getFlockId(), flock.getFlockCode(), flock.getFlockName(),
                flock.getBirdType(), breedName, standard,
                fcr, d.feedKg(), d.gainKg(), d.weighDate(), d.status(), d.message());
    }

    private BigDecimal callFcrFunction(Long flockId) {
        CallableStatementCallback<BigDecimal> cb = cs -> {
            cs.execute();
            return cs.getBigDecimal(1);
        };
        return jdbc.execute(con -> {
            CallableStatement cs = con.prepareCall("{ ? = call feed_conversion_ratio(?) }");
            cs.registerOutParameter(1, Types.NUMERIC);
            cs.setLong(2, flockId);
            return cs;
        }, cb);
    }

    private FcrDetails callFcrDetails(Long flockId) {
        CallableStatementCallback<FcrDetails> cb = cs -> {
            cs.execute();
            Date weigh = cs.getDate(5);
            return new FcrDetails(cs.getBigDecimal(2), cs.getBigDecimal(3), cs.getBigDecimal(4),
                    weigh == null ? null : weigh.toLocalDate(), cs.getString(6), cs.getString(7));
        };
        return jdbc.execute(con -> {
            CallableStatement cs = con.prepareCall("{ call flock_fcr_details(?, ?, ?, ?, ?, ?, ?) }");
            cs.setLong(1, flockId);
            cs.registerOutParameter(2, Types.NUMERIC);   // feed kg
            cs.registerOutParameter(3, Types.NUMERIC);   // weight gain kg
            cs.registerOutParameter(4, Types.NUMERIC);   // fcr
            cs.registerOutParameter(5, Types.DATE);      // latest weigh date
            cs.registerOutParameter(6, Types.VARCHAR);   // status
            cs.registerOutParameter(7, Types.VARCHAR);   // message
            return cs;
        }, cb);
    }

    private record FcrDetails(BigDecimal feedKg, BigDecimal gainKg, BigDecimal fcr, LocalDate weighDate,
                              String status, String message) {
    }

    // ------------------------------------------------------------------ B. weekly mortality alerts

    /**
     * Weekly mortality alerts.
     * <ul>
     *   <li><b>Admin</b>: runs GENERATE_WEEKLY_MORTALITY_ALERTS, which evaluates EVERY farm and stores new alerts,
     *       then returns all of them (unchanged Phase 4 behaviour).</li>
     *   <li><b>Farm Manager</b>: the procedure is NOT executed (it has global side effects on other owners' rows).
     *       Only alerts that already exist in MORTALITY_ALERTS for the manager's own farms are read.</li>
     * </ul>
     */
    @Transactional
    public PlsqlDto.MortalityAlertsResponse mortalityAlerts(LocalDate weekStart) {
        LocalDate monday = (weekStart != null ? weekStart : LocalDate.now())
                .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        if (!access.isAdmin()) {
            return storedMortalityAlerts(monday);
        }
        return generateMortalityAlerts(monday);
    }

    /** Read-only: the alerts already stored for the caller's own farms (ownership taken from USER_FARMS). */
    private PlsqlDto.MortalityAlertsResponse storedMortalityAlerts(LocalDate monday) {
        Long userId = access.user().id();
        List<PlsqlDto.MortalityAlert> alerts = jdbc.query(STORED_ALERTS_SQL, (rs, row) ->
                new PlsqlDto.MortalityAlert(
                        rs.getLong("alert_id"), rs.getLong("flock_id"),
                        rs.getString("flock_code"), rs.getString("flock_name"),
                        rs.getLong("farm_id"), rs.getString("farm_name"),
                        rs.getLong("shed_id"), rs.getString("shed_code"), rs.getString("shed_name"),
                        rs.getDate("period_start").toLocalDate(), rs.getDate("period_end").toLocalDate(),
                        rs.getInt("starting_count"), rs.getInt("dead_birds"),
                        rs.getBigDecimal("mortality_pct"), rs.getBigDecimal("threshold_pct"),
                        rs.getString("status")),
                userId, Date.valueOf(monday), Date.valueOf(monday.plusDays(6)), MORTALITY_THRESHOLD_PCT);
        return new PlsqlDto.MortalityAlertsResponse(monday, monday.plusDays(6), MORTALITY_THRESHOLD_PCT,
                0, 0, alerts.size(), alerts, false);
    }

    /** ADMIN ONLY. Runs the Phase 4 procedure for all farms. */
    private PlsqlDto.MortalityAlertsResponse generateMortalityAlerts(LocalDate monday) {
        CallableStatementCallback<PlsqlDto.MortalityAlertsResponse> cb = cs -> {
            cs.execute();
            int inserted = cs.getInt(3);
            int updated = cs.getInt(4);
            List<PlsqlDto.MortalityAlert> alerts = new ArrayList<>();
            try (ResultSet rs = (ResultSet) cs.getObject(5)) {
                while (rs.next()) {
                    alerts.add(new PlsqlDto.MortalityAlert(
                            rs.getLong("alert_id"), rs.getLong("flock_id"),
                            rs.getString("flock_code"), rs.getString("flock_name"),
                            rs.getLong("farm_id"), rs.getString("farm_name"),
                            rs.getLong("shed_id"), rs.getString("shed_code"), rs.getString("shed_name"),
                            rs.getDate("period_start").toLocalDate(), rs.getDate("period_end").toLocalDate(),
                            rs.getInt("starting_count"), rs.getInt("dead_birds"),
                            rs.getBigDecimal("mortality_pct"), rs.getBigDecimal("threshold_pct"),
                            rs.getString("status")));
                }
            }
            return new PlsqlDto.MortalityAlertsResponse(monday, monday.plusDays(6), MORTALITY_THRESHOLD_PCT,
                    inserted, updated, alerts.size(), alerts, true);
        };
        try {
            return jdbc.execute(con -> {
                CallableStatement cs = con.prepareCall("{ call generate_weekly_mortality_alerts(?, ?, ?, ?, ?) }");
                cs.setDate(1, Date.valueOf(monday));
                cs.setBigDecimal(2, MORTALITY_THRESHOLD_PCT);
                cs.registerOutParameter(3, Types.NUMERIC);       // alerts inserted
                cs.registerOutParameter(4, Types.NUMERIC);       // alerts updated
                cs.registerOutParameter(5, Types.REF_CURSOR);    // the alert list
                return cs;
            }, cb);
        } catch (DataAccessException ex) {
            throw translateArgumentError(ex);
        }
    }

    // ------------------------------------------------------------------ C. vaccinations by shed

    @Transactional(readOnly = true)
    public PlsqlDto.UpcomingVaccinationsResponse upcomingVaccinations(int days) {
        if (days < 1 || days > 90) {
            throw new BusinessRuleException("days must be between 1 and 90.");
        }
        LocalDate today = LocalDate.now();
        FarmAccess.Scope scope = access.scope();

        CallableStatementCallback<PlsqlDto.UpcomingVaccinationsResponse> cb = cs -> {
            cs.execute();
            Map<Long, PlsqlDto.ShedVaccinations> byShed = new LinkedHashMap<>();   // keeps the cursor's shed order
            int total = 0;
            try (ResultSet rs = (ResultSet) cs.getObject(3)) {
                while (rs.next()) {
                    if (!scope.allows(rs.getLong("farm_id"))) {
                        continue;
                    }
                    Long shedId = rs.getLong("shed_id");
                    PlsqlDto.ShedVaccinations group = byShed.get(shedId);
                    if (group == null) {
                        group = new PlsqlDto.ShedVaccinations(shedId, rs.getString("shed_code"),
                                rs.getString("shed_name"), rs.getLong("farm_id"), rs.getString("farm_name"),
                                new ArrayList<>());
                        byShed.put(shedId, group);
                    }
                    group.vaccinations().add(new PlsqlDto.VaccinationItem(
                            rs.getLong("vaccination_id"), rs.getLong("flock_id"),
                            rs.getString("flock_code"), rs.getString("flock_name"), rs.getInt("flock_birds"),
                            rs.getString("vaccine_name"), rs.getString("disease_target"),
                            rs.getString("admin_method"), rs.getDate("due_date").toLocalDate(),
                            rs.getLong("days_to_due"), rs.getString("vacc_status")));
                    total++;
                }
            }
            return new PlsqlDto.UpcomingVaccinationsResponse(today, today.plusDays(days), days, total,
                    new ArrayList<>(byShed.values()));
        };
        try {
            return jdbc.execute(con -> {
                CallableStatement cs = con.prepareCall("{ call upcoming_vaccinations(?, ?, ?) }");
                cs.setInt(1, days);
                cs.setDate(2, Date.valueOf(today));
                cs.registerOutParameter(3, Types.REF_CURSOR);
                return cs;
            }, cb);
        } catch (DataAccessException ex) {
            throw translateArgumentError(ex);
        }
    }

    // ------------------------------------------------------------------ error helpers

    /** ORA-20011 / ORA-20021 (rejected arguments) become HTTP 422; everything else is rethrown unchanged. */
    private RuntimeException translateArgumentError(DataAccessException ex) {
        SQLException sql = sqlCause(ex);
        if (sql != null && sql.getErrorCode() >= ORA_BAD_ARGUMENT_FIRST && sql.getErrorCode() <= ORA_BAD_ARGUMENT_LAST) {
            return new BusinessRuleException(oraMessage(sql));
        }
        return ex;
    }

    private static SQLException sqlCause(Throwable t) {
        while (t != null) {
            if (t instanceof SQLException s) {
                return s;
            }
            t = t.getCause();
        }
        return null;
    }

    /** "ORA-20021: p_days must be ...\nORA-06512: at ..." -> "p_days must be ..." */
    static String oraMessage(SQLException e) {
        String m = e.getMessage() == null ? "" : e.getMessage();
        int nl = m.indexOf('\n');
        String first = nl >= 0 ? m.substring(0, nl) : m;
        return first.replaceFirst("^ORA-\\d+:\\s*", "").trim();
    }
}

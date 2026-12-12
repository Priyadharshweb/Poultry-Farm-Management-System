package com.poultry.service;

import com.poultry.dto.PlsqlDto;
import com.poultry.repository.FlockRepository;
import com.poultry.security.AuthUser;
import com.poultry.security.FarmAccess;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.jdbc.core.CallableStatementCallback;
import org.springframework.jdbc.core.CallableStatementCreator;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.ResultSet;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

/**
 * GENERATE_WEEKLY_MORTALITY_ALERTS evaluates every farm and writes rows. Only an Admin may run it; a Farm Manager
 * only READS alerts that already exist for their own farms.
 */
class MortalityAlertsSecurityTest {

    private static final LocalDate A_THURSDAY = LocalDate.of(2026, 12, 10);
    private static final LocalDate ITS_MONDAY = LocalDate.of(2026, 12, 7);

    private JdbcTemplate jdbc;
    private FarmAccess access;
    private PlsqlService service;

    @BeforeEach
    void setUp() {
        jdbc = mock(JdbcTemplate.class);
        access = mock(FarmAccess.class);
        service = new PlsqlService(jdbc, mock(FlockRepository.class), access);
    }

    private void callerIs(String role) {
        when(access.user()).thenReturn(new AuthUser(7L, "user7", "User 7", role));
        when(access.isAdmin()).thenReturn("ADMIN".equals(role));
    }

    @SuppressWarnings("unchecked")
    private static void neverRunsTheProcedure(JdbcTemplate jdbc) {
        verify(jdbc, never()).execute(any(CallableStatementCreator.class), any(CallableStatementCallback.class));
    }

    @Test
    void aFarmManagerNeverExecutesTheProcedure() {
        callerIs("FARM_MANAGER");

        PlsqlDto.MortalityAlertsResponse r = service.mortalityAlerts(A_THURSDAY);

        neverRunsTheProcedure(jdbc);
        assertFalse(r.generated());
        assertEquals(0, r.newAlerts());
        assertEquals(0, r.updatedAlerts());
        assertEquals(ITS_MONDAY, r.weekStart());
        assertEquals(ITS_MONDAY.plusDays(6), r.weekEnd());
    }

    @Test
    void staffIsTreatedLikeAManagerAndCannotRunTheProcedureEither() {
        callerIs("STAFF");
        service.mortalityAlerts(null);
        neverRunsTheProcedure(jdbc);
    }

    @Test
    void theManagersQueryIsLimitedToTheirOwnUserIdAndWeekAndIsReadOnly() {
        callerIs("FARM_MANAGER");

        service.mortalityAlerts(A_THURSDAY);

        // parameters, in order: user id, week start, week end, threshold
        verify(jdbc).query(eq(PlsqlService.STORED_ALERTS_SQL), any(RowMapper.class),
                eq(7L), eq(Date.valueOf(ITS_MONDAY)), eq(Date.valueOf(ITS_MONDAY.plusDays(6))),
                eq(PlsqlService.MORTALITY_THRESHOLD_PCT));
        verifyNoMoreInteractions(jdbc);

        String sql = PlsqlService.STORED_ALERTS_SQL.toLowerCase();
        assertTrue(sql.contains("join user_farms uf on uf.farm_id = fm.farm_id"));
        assertTrue(sql.contains("uf.user_id = ?"));
        assertTrue(sql.trim().startsWith("select"));
        for (String writeKeyword : List.of("insert ", "update ", "delete ", "merge ", "generate_weekly_mortality_alerts")) {
            assertFalse(sql.contains(writeKeyword), "the read-only query must not contain: " + writeKeyword);
        }
    }

    @Test
    void storedAlertRowsAreMappedAndFlaggedAsNotGenerated() throws Exception {
        callerIs("FARM_MANAGER");
        ResultSet rs = mock(ResultSet.class);
        when(rs.getLong("alert_id")).thenReturn(1L);
        when(rs.getLong("flock_id")).thenReturn(2L);
        when(rs.getString("flock_code")).thenReturn("FL-1");
        when(rs.getString("flock_name")).thenReturn("Flock one");
        when(rs.getLong("farm_id")).thenReturn(10L);
        when(rs.getString("farm_name")).thenReturn("My farm");
        when(rs.getLong("shed_id")).thenReturn(3L);
        when(rs.getString("shed_code")).thenReturn("S1");
        when(rs.getString("shed_name")).thenReturn("Shed 1");
        when(rs.getDate("period_start")).thenReturn(Date.valueOf(ITS_MONDAY));
        when(rs.getDate("period_end")).thenReturn(Date.valueOf(ITS_MONDAY.plusDays(6)));
        when(rs.getInt("starting_count")).thenReturn(1000);
        when(rs.getInt("dead_birds")).thenReturn(25);
        when(rs.getBigDecimal("mortality_pct")).thenReturn(new BigDecimal("2.50"));
        when(rs.getBigDecimal("threshold_pct")).thenReturn(BigDecimal.ONE);
        when(rs.getString("status")).thenReturn("OPEN");
        when(jdbc.query(eq(PlsqlService.STORED_ALERTS_SQL), any(RowMapper.class), any(), any(), any(), any()))
                .thenAnswer(inv -> {
                    RowMapper<PlsqlDto.MortalityAlert> mapper = inv.getArgument(1);
                    return List.of(mapper.mapRow(rs, 0));
                });

        PlsqlDto.MortalityAlertsResponse r = service.mortalityAlerts(ITS_MONDAY);

        assertFalse(r.generated());
        assertEquals(1, r.total());
        PlsqlDto.MortalityAlert a = r.alerts().get(0);
        assertEquals("FL-1", a.flockCode());
        assertEquals(10L, a.farmId());
        assertEquals(new BigDecimal("2.50"), a.mortalityPct());
    }

    @Test
    @SuppressWarnings("unchecked")
    void onlyAnAdminRunsTheProcedureAndSeesTheResultItProduces() {
        callerIs("ADMIN");
        PlsqlDto.MortalityAlertsResponse produced = new PlsqlDto.MortalityAlertsResponse(
                ITS_MONDAY, ITS_MONDAY.plusDays(6), BigDecimal.ONE, 2, 1, 3, List.of(), true);
        when(jdbc.execute(any(CallableStatementCreator.class), any(CallableStatementCallback.class))).thenReturn(produced);

        PlsqlDto.MortalityAlertsResponse r = service.mortalityAlerts(A_THURSDAY);

        assertSame(produced, r);
        assertTrue(r.generated());
        ArgumentCaptor<CallableStatementCreator> creator = ArgumentCaptor.forClass(CallableStatementCreator.class);
        verify(jdbc, times(1)).execute(creator.capture(), any(CallableStatementCallback.class));
        verifyNoMoreInteractions(jdbc);       // and no stored-alert query on the Admin path
    }

    @Test
    void anAdminCallWithNoDateEvaluatesTheCurrentWeek() throws Exception {
        callerIs("ADMIN");
        java.sql.Connection con = mock(java.sql.Connection.class);
        java.sql.CallableStatement cs = mock(java.sql.CallableStatement.class);
        when(con.prepareCall("{ call generate_weekly_mortality_alerts(?, ?, ?, ?, ?) }")).thenReturn(cs);
        when(jdbc.execute(any(CallableStatementCreator.class), any(CallableStatementCallback.class))).thenAnswer(inv -> {
            CallableStatementCreator c = inv.getArgument(0);
            c.createCallableStatement(con);
            return null;
        });

        service.mortalityAlerts(null);

        LocalDate expected = LocalDate.now().with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
        verify(cs).setDate(1, Date.valueOf(expected));
        verify(cs).setBigDecimal(2, PlsqlService.MORTALITY_THRESHOLD_PCT);
    }
}

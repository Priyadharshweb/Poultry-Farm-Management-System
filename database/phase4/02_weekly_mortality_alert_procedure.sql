-- =====================================================================
-- 02_weekly_mortality_alert_procedure.sql  |  Phase 4 / Feature B - Weekly Mortality Alerts
-- Run as POULTRY (Run Script / F5). Safe to re-run: CREATE OR REPLACE only.
-- Creates:  GENERATE_WEEKLY_MORTALITY_ALERTS (procedure)
--
-- NO TABLE CHANGES: it stores alerts in the EXISTING table MORTALITY_ALERTS
-- (unique key uq_ma_flock_period = flock + period_start + period_end => no duplicates).
--
-- DEFINITIONS
--   week          = ISO calendar week, Monday..Sunday (p_week_start is normalised to its Monday;
--                   NULL = the current week). The current week is partial until Sunday.
--   dead (week)   = SUM(MORTALITY_LOG.dead_birds) with log_date inside the week.
--                   Every reason counts, CULLING included (MORTALITY_LOG stores culls too).
--   DENOMINATOR   = birds at the START of the week
--                 = FLOCKS.initial_count
--                   - deaths logged BEFORE the week   (MORTALITY_LOG)
--                   - birds sold BEFORE the week      (BIRD_SALES)
--                   (same arithmetic the app uses to keep FLOCKS.current_count; flocks placed
--                    mid-week simply start from initial_count.)
--   mortality %   = dead (week) x 100 / birds at start of week
--   ALERT         = mortality % STRICTLY GREATER than the threshold (default 1; exactly 1.00% is not an alert).
--                   Compared unrounded; stored rounded to 2 decimals.
--   flocks in scope = placed on/before the week end AND (no end_date OR ended on/after the week start),
--                   whatever their status. Flocks with no deaths that week are never alerted.
--
-- BEHAVIOUR
--   * Inserts one alert per flock+week; re-running only UPDATES a row whose numbers changed, so no duplicates.
--   * Never deletes. If a mortality entry is later corrected so the flock no longer exceeds the threshold,
--     the old alert row stays in the table (the returned list hides it) - close it by setting STATUS = 'RESOLVED'.
--   * Does NOT commit: the caller owns the transaction (Spring commits; in SQL Developer use COMMIT / ROLLBACK).
--   * p_result lists the alerts of that week above the threshold, worst first, with flock, shed and farm details.
-- =====================================================================

CREATE OR REPLACE PROCEDURE generate_weekly_mortality_alerts (
  p_week_start      IN  DATE   DEFAULT NULL,
  p_threshold_pct   IN  NUMBER DEFAULT 1,
  p_alerts_inserted OUT NUMBER,
  p_alerts_updated  OUT NUMBER,
  p_result          OUT SYS_REFCURSOR
) AS
  v_start     DATE;
  v_end       DATE;
  v_threshold NUMBER;
  v_before    NUMBER;
  v_after     NUMBER;
  v_merged    NUMBER;
BEGIN
  v_threshold := ROUND(NVL(p_threshold_pct, 1), 2);
  IF v_threshold <= 0 OR v_threshold > 100 THEN
    RAISE_APPLICATION_ERROR(-20011, 'p_threshold_pct must be greater than 0 and at most 100.');
  END IF;

  v_start := TRUNC(NVL(p_week_start, SYSDATE), 'IW');   -- Monday of the ISO week
  v_end   := v_start + 6;                               -- Sunday

  SELECT COUNT(*)
    INTO v_before
    FROM mortality_alerts
   WHERE period_start = v_start
     AND period_end   = v_end;

  MERGE INTO mortality_alerts a
  USING (
    SELECT x.flock_id, x.starting_count, x.dead_week
      FROM (
            SELECT f.flock_id,
                   f.initial_count
                   - NVL((SELECT SUM(m.dead_birds)
                            FROM mortality_log m
                           WHERE m.flock_id = f.flock_id
                             AND m.log_date < v_start), 0)
                   - NVL((SELECT SUM(b.quantity)
                            FROM bird_sales b
                           WHERE b.flock_id = f.flock_id
                             AND b.sale_date < v_start), 0)        AS starting_count,
                   NVL((SELECT SUM(m.dead_birds)
                          FROM mortality_log m
                         WHERE m.flock_id = f.flock_id
                           AND m.log_date >= v_start
                           AND m.log_date <  v_end + 1), 0)        AS dead_week
              FROM flocks f
             WHERE f.start_date <= v_end
               AND (f.end_date IS NULL OR f.end_date >= v_start)
           ) x
     WHERE x.dead_week > 0
       AND x.starting_count > 0
       AND x.dead_week * 100 > v_threshold * x.starting_count
  ) s
  ON (a.flock_id = s.flock_id AND a.period_start = v_start AND a.period_end = v_end)
  WHEN MATCHED THEN
    UPDATE SET a.starting_count = s.starting_count,
               a.dead_birds     = s.dead_week,
               a.mortality_pct  = ROUND(s.dead_week * 100 / s.starting_count, 2),
               a.threshold_pct  = v_threshold
     WHERE a.starting_count <> s.starting_count
        OR a.dead_birds     <> s.dead_week
        OR a.threshold_pct  <> v_threshold
  WHEN NOT MATCHED THEN
    INSERT (flock_id, period_start, period_end, starting_count, dead_birds, mortality_pct, threshold_pct)
    VALUES (s.flock_id, v_start, v_end, s.starting_count, s.dead_week,
            ROUND(s.dead_week * 100 / s.starting_count, 2), v_threshold);

  v_merged := SQL%ROWCOUNT;                              -- rows inserted + rows actually changed

  SELECT COUNT(*)
    INTO v_after
    FROM mortality_alerts
   WHERE period_start = v_start
     AND period_end   = v_end;

  p_alerts_inserted := v_after - v_before;
  p_alerts_updated  := v_merged - p_alerts_inserted;

  OPEN p_result FOR
    SELECT a.alert_id,
           a.flock_id,
           f.flock_code,
           f.flock_name,
           fm.farm_id,
           fm.farm_name,
           s.shed_id,
           s.shed_code,
           s.shed_name,
           a.period_start,
           a.period_end,
           a.starting_count,
           a.dead_birds,
           a.mortality_pct,
           a.threshold_pct,
           a.status
      FROM mortality_alerts a
      JOIN flocks f  ON f.flock_id = a.flock_id
      JOIN sheds  s  ON s.shed_id  = f.shed_id
      JOIN farms  fm ON fm.farm_id = s.farm_id
     WHERE a.period_start = v_start
       AND a.period_end   = v_end
       AND a.dead_birds * 100 > v_threshold * a.starting_count
     ORDER BY a.mortality_pct DESC, f.flock_code;
END generate_weekly_mortality_alerts;
/
SHOW ERRORS

SELECT object_name, object_type, status
  FROM user_objects
 WHERE object_name = 'GENERATE_WEEKLY_MORTALITY_ALERTS';

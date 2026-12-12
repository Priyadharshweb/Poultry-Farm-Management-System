-- =====================================================================
-- 04_plsql_tests.sql  |  Phase 4 - Level 1 tests (Oracle SQL Developer)
-- Run AFTER 01, 02, 03.  Run Script (F5).  Contains NO DDL.
--
-- WHAT IT DOES
--   Builds a small, clearly labelled test data set (flocks P4-TEST-001..006, sheds P4-TST / P4-TST2) with dates
--   relative to today, runs every Phase 4 object against it and prints PASS / FAIL per check.
--   Your real farms, sheds, flocks and records are never modified.
--
--   KEEP_TEST_DATA = N (default): everything is ROLLED BACK at the end -> database unchanged.
--   KEEP_TEST_DATA = Y          : test data is COMMITTED so you can test the REST APIs and the React UI
--                                 (Level 2/3). Remove it afterwards with 05_cleanup_test_data.sql.
--
-- NOTE: keep SQL Developer auto-commit OFF while running with N (Tools > Preferences > Database > Advanced).
--       The last step verifies the rollback and tells you if test rows remain.
-- =====================================================================
SET SERVEROUTPUT ON
SET DEFINE ON
DEFINE keep_test_data = 'N'

PROMPT
PROMPT ===== Step 0: remove leftovers of an earlier run (only P4-TEST-% flocks and P4-TST% sheds) =====
BEGIN
  DELETE FROM mortality_alerts WHERE flock_id IN (SELECT flock_id FROM flocks WHERE flock_code LIKE 'P4-TEST-%');
  DELETE FROM mortality_log    WHERE flock_id IN (SELECT flock_id FROM flocks WHERE flock_code LIKE 'P4-TEST-%');
  DELETE FROM vaccinations     WHERE flock_id IN (SELECT flock_id FROM flocks WHERE flock_code LIKE 'P4-TEST-%');
  DELETE FROM feed_issues      WHERE flock_id IN (SELECT flock_id FROM flocks WHERE flock_code LIKE 'P4-TEST-%');
  DELETE FROM flock_weights    WHERE flock_id IN (SELECT flock_id FROM flocks WHERE flock_code LIKE 'P4-TEST-%');
  DELETE FROM bird_sales       WHERE flock_id IN (SELECT flock_id FROM flocks WHERE flock_code LIKE 'P4-TEST-%');
  DELETE FROM flocks WHERE flock_code LIKE 'P4-TEST-%';
  DELETE FROM sheds  WHERE shed_code  LIKE 'P4-TST%';
  DBMS_OUTPUT.PUT_LINE('leftover test rows removed (if any)');
END;
/

PROMPT
PROMPT ===== Step 1: create test data =====
DECLARE
  v_week   DATE := TRUNC(SYSDATE, 'IW') - 7;     -- Monday of LAST week: fully in the past, so results do not depend on today's weekday
  v_today  DATE := TRUNC(SYSDATE);
  v_shed1  NUMBER;
  v_shed2  NUMBER;
  v_breed  NUMBER;
  v_feed   NUMBER;
  v_f1 NUMBER; v_f2 NUMBER; v_f3 NUMBER; v_f4 NUMBER; v_f5 NUMBER; v_f6 NUMBER;
BEGIN
  INSERT INTO sheds (farm_id, shed_code, shed_name, shed_type, capacity)
    SELECT MIN(farm_id), 'P4-TST',  'Phase 4 Test Shed 1', 'BROILER', 2000 FROM farms;
  INSERT INTO sheds (farm_id, shed_code, shed_name, shed_type, capacity)
    SELECT MIN(farm_id), 'P4-TST2', 'Phase 4 Test Shed 2', 'BROILER', 2000 FROM farms;
  SELECT shed_id INTO v_shed1 FROM sheds WHERE shed_code = 'P4-TST';
  SELECT shed_id INTO v_shed2 FROM sheds WHERE shed_code = 'P4-TST2';
  SELECT MIN(breed_id)     INTO v_breed FROM breeds     WHERE bird_type = 'BROILER';
  SELECT MIN(feed_type_id) INTO v_feed  FROM feed_types WHERE bird_type = 'BROILER';

  -- flocks (current_count = initial - deaths - sold, as the application keeps it)
  INSERT INTO flocks (flock_code, flock_name, shed_id, breed_id, bird_type, initial_count, current_count,
                      chick_weight_kg, start_date, end_date, status)
  VALUES ('P4-TEST-001', 'Phase 4 test: FCR + alert + vaccines', v_shed1, v_breed, 'BROILER', 1000, 872,
          0.040, v_week - 21, NULL, 'ACTIVE') RETURNING flock_id INTO v_f1;
  INSERT INTO flocks (flock_code, flock_name, shed_id, breed_id, bird_type, initial_count, current_count,
                      chick_weight_kg, start_date, end_date, status)
  VALUES ('P4-TEST-002', 'Phase 4 test: exactly 1 percent', v_shed1, v_breed, 'BROILER', 1000, 990,
          0.040, v_week - 14, v_today, 'COMPLETED') RETURNING flock_id INTO v_f2;
  INSERT INTO flocks (flock_code, flock_name, shed_id, breed_id, bird_type, initial_count, current_count,
                      chick_weight_kg, start_date, end_date, status)
  VALUES ('P4-TEST-003', 'Phase 4 test: weigh-in but no feed', v_shed1, v_breed, 'BROILER', 500, 494,
          0.040, v_week - 14, v_today, 'COMPLETED') RETURNING flock_id INTO v_f3;
  INSERT INTO flocks (flock_code, flock_name, shed_id, breed_id, bird_type, initial_count, current_count,
                      chick_weight_kg, start_date, end_date, status)
  VALUES ('P4-TEST-004', 'Phase 4 test: no records at all', v_shed1, v_breed, 'BROILER', 800, 800,
          0.040, v_week - 14, v_today, 'COMPLETED') RETURNING flock_id INTO v_f4;
  INSERT INTO flocks (flock_code, flock_name, shed_id, breed_id, bird_type, initial_count, current_count,
                      chick_weight_kg, start_date, end_date, status)
  VALUES ('P4-TEST-005', 'Phase 4 test: deaths this week', v_shed1, v_breed, 'BROILER', 800, 788,
          0.040, v_week - 14, v_today, 'COMPLETED') RETURNING flock_id INTO v_f5;
  INSERT INTO flocks (flock_code, flock_name, shed_id, breed_id, bird_type, initial_count, current_count,
                      chick_weight_kg, start_date, end_date, status)
  VALUES ('P4-TEST-006', 'Phase 4 test: second shed', v_shed2, v_breed, 'BROILER', 600, 600,
          0.040, v_week - 5, NULL, 'ACTIVE') RETURNING flock_id INTO v_f6;

  -- P4-TEST-001: 28 deaths in total (15 before last week, 13 inside it), 100 birds sold before last week
  INSERT INTO mortality_log (flock_id, log_date, dead_birds, reason) VALUES (v_f1, v_week - 10, 10, 'DISEASE');
  INSERT INTO mortality_log (flock_id, log_date, dead_birds, reason) VALUES (v_f1, v_week - 3,   5, 'DISEASE');
  INSERT INTO mortality_log (flock_id, log_date, dead_birds, reason) VALUES (v_f1, v_week + 1,   6, 'DISEASE');
  INSERT INTO mortality_log (flock_id, log_date, dead_birds, reason) VALUES (v_f1, v_week + 3,   7, 'HEAT_STRESS');
  INSERT INTO bird_sales (invoice_no, flock_id, customer_name, sale_date, quantity, avg_weight_kg, unit_price, payment_status)
  VALUES ('P4-TEST-INV-1', v_f1, 'Phase 4 Test Customer', v_week - 2, 100, 1.000, 90, 'PAID');
  -- feed: 2300 kg up to the last weigh-in (+6) and 250 kg AFTER it (+7) that must be ignored
  INSERT INTO feed_issues (flock_id, feed_type_id, issue_date, quantity_kg, cost_per_kg) VALUES (v_f1, v_feed, v_week - 10, 500, 42);
  INSERT INTO feed_issues (flock_id, feed_type_id, issue_date, quantity_kg, cost_per_kg) VALUES (v_f1, v_feed, v_week - 3,  700, 42);
  INSERT INTO feed_issues (flock_id, feed_type_id, issue_date, quantity_kg, cost_per_kg) VALUES (v_f1, v_feed, v_week + 2,  800, 42);
  INSERT INTO feed_issues (flock_id, feed_type_id, issue_date, quantity_kg, cost_per_kg) VALUES (v_f1, v_feed, v_week + 6,  300, 42);
  INSERT INTO feed_issues (flock_id, feed_type_id, issue_date, quantity_kg, cost_per_kg) VALUES (v_f1, v_feed, v_week + 7,  250, 42);
  INSERT INTO flock_weights (flock_id, weigh_date, sample_size, avg_weight_kg) VALUES (v_f1, v_week - 7, 50, 0.500);
  INSERT INTO flock_weights (flock_id, weigh_date, sample_size, avg_weight_kg) VALUES (v_f1, v_week + 6, 60, 1.500);

  -- P4-TEST-002: 10 dead of 1000 = exactly 1.00% (NOT an alert); weigh-in below placement weight (negative gain)
  INSERT INTO mortality_log (flock_id, log_date, dead_birds, reason) VALUES (v_f2, v_week + 2, 10, 'DISEASE');
  INSERT INTO feed_issues (flock_id, feed_type_id, issue_date, quantity_kg, cost_per_kg) VALUES (v_f2, v_feed, v_week + 6, 100, 42);
  INSERT INTO flock_weights (flock_id, weigh_date, sample_size, avg_weight_kg) VALUES (v_f2, v_week + 6, 30, 0.030);

  -- P4-TEST-003: 6 dead of 500 = 1.20% (alert); weigh-in but NO feed
  INSERT INTO mortality_log (flock_id, log_date, dead_birds, reason) VALUES (v_f3, v_week + 4, 6, 'DISEASE');
  INSERT INTO flock_weights (flock_id, weigh_date, sample_size, avg_weight_kg) VALUES (v_f3, v_week + 6, 30, 1.000);

  -- P4-TEST-004: nothing at all (no mortality, no weights, no feed)

  -- P4-TEST-005: 12 dead TODAY of 800 = 1.50%  -> shows up in the CURRENT week (dashboard)
  INSERT INTO mortality_log (flock_id, log_date, dead_birds, reason) VALUES (v_f5, v_today, 12, 'DISEASE');

  -- vaccinations for P4-TEST-001 (shed 1) and P4-TEST-006 (shed 2)
  INSERT INTO vaccinations (flock_id, vaccine_name, disease_target, method, due_date, status)
    VALUES (v_f1, 'P4 Vaccine A today',        'Test', 'EYE_DROP',       v_today,     'SCHEDULED');
  INSERT INTO vaccinations (flock_id, vaccine_name, disease_target, method, due_date, status)
    VALUES (v_f1, 'P4 Vaccine B in 3 days',    'Test', 'INJECTION',      v_today + 3, 'SCHEDULED');
  INSERT INTO vaccinations (flock_id, vaccine_name, disease_target, method, due_date, status)
    VALUES (v_f1, 'P4 Vaccine C in 7 days',    'Test', 'SPRAY',          v_today + 7, 'SCHEDULED');
  INSERT INTO vaccinations (flock_id, vaccine_name, disease_target, method, due_date, status)
    VALUES (v_f1, 'P4 Vaccine D in 8 days',    'Test', 'SPRAY',          v_today + 8, 'SCHEDULED');
  INSERT INTO vaccinations (flock_id, vaccine_name, disease_target, method, due_date, status)
    VALUES (v_f1, 'P4 Vaccine E yesterday',    'Test', 'SPRAY',          v_today - 1, 'SCHEDULED');
  INSERT INTO vaccinations (flock_id, vaccine_name, disease_target, method, due_date, status)
    VALUES (v_f1, 'P4 Vaccine F cancelled',    'Test', 'SPRAY',          v_today + 2, 'CANCELLED');
  INSERT INTO vaccinations (flock_id, vaccine_name, disease_target, method, due_date, administered_date, status)
    VALUES (v_f1, 'P4 Vaccine G completed',    'Test', 'SPRAY',          v_today + 4, v_today, 'COMPLETED');
  INSERT INTO vaccinations (flock_id, vaccine_name, disease_target, method, due_date, status)
    VALUES (v_f6, 'P4 Vaccine H second shed',  'Test', 'DRINKING_WATER', v_today + 1, 'SCHEDULED');

  DBMS_OUTPUT.PUT_LINE('test data created. Test week (use ?weekStart= for the API): ' || TO_CHAR(v_week, 'YYYY-MM-DD'));
END;
/

PROMPT
PROMPT ===== Step 2: FEED_CONVERSION_RATIO / FLOCK_FCR_DETAILS =====
DECLARE
  v_f1 NUMBER; v_f2 NUMBER; v_f3 NUMBER; v_f4 NUMBER;
  v_week DATE := TRUNC(SYSDATE, 'IW') - 7;
  v_feed NUMBER; v_gain NUMBER; v_fcr NUMBER; v_wd DATE; v_status VARCHAR2(30); v_msg VARCHAR2(1000);
  v_sql_fcr NUMBER;

  PROCEDURE chk (p_name IN VARCHAR2, p_ok IN BOOLEAN, p_detail IN VARCHAR2 DEFAULT NULL) IS
  BEGIN
    DBMS_OUTPUT.PUT_LINE(RPAD(p_name, 64) || CASE WHEN p_ok THEN 'PASS' ELSE '*** FAIL ***' END
                         || CASE WHEN p_detail IS NOT NULL THEN '   ' || p_detail END);
  END chk;

  PROCEDURE expect_error (p_name IN VARCHAR2, p_flock IN NUMBER, p_code IN NUMBER) IS
    v_x NUMBER;
  BEGIN
    v_x := feed_conversion_ratio(p_flock);
    chk(p_name, FALSE, 'no error raised, returned ' || v_x);
  EXCEPTION
    WHEN OTHERS THEN
      chk(p_name, SQLCODE = p_code, SUBSTR(SQLERRM, 1, 110));
  END expect_error;
BEGIN
  SELECT flock_id INTO v_f1 FROM flocks WHERE flock_code = 'P4-TEST-001';
  SELECT flock_id INTO v_f2 FROM flocks WHERE flock_code = 'P4-TEST-002';
  SELECT flock_id INTO v_f3 FROM flocks WHERE flock_code = 'P4-TEST-003';
  SELECT flock_id INTO v_f4 FROM flocks WHERE flock_code = 'P4-TEST-004';

  flock_fcr_details(v_f1, v_feed, v_gain, v_fcr, v_wd, v_status, v_msg);
  chk('details: status OK',                            v_status = 'OK', v_status);
  chk('details: feed = 2300 kg (250 kg after weigh-in ignored)', v_feed = 2300, TO_CHAR(v_feed));
  chk('details: weight gain = 1368 kg',                v_gain = 1368, TO_CHAR(v_gain));
  chk('details: FCR = 1.68',                           v_fcr = 1.68, TO_CHAR(v_fcr));
  chk('details: latest weigh date = last Monday + 6',  v_wd = v_week + 6, TO_CHAR(v_wd, 'YYYY-MM-DD'));
  DBMS_OUTPUT.PUT_LINE('   message: ' || v_msg);

  chk('function returns 1.68',                         feed_conversion_ratio(v_f1) = 1.68);
  SELECT feed_conversion_ratio(flock_id) INTO v_sql_fcr FROM flocks WHERE flock_code = 'P4-TEST-001';
  chk('function callable from SQL (SELECT ... FROM flocks)', v_sql_fcr = 1.68, TO_CHAR(v_sql_fcr));

  expect_error('invalid flock id -1      -> ORA-20001', -1,   -20001);
  expect_error('NULL flock id            -> ORA-20001', NULL, -20001);
  expect_error('no weigh-ins             -> ORA-20002', v_f4, -20002);
  expect_error('weigh-in but no feed     -> ORA-20003', v_f3, -20003);
  expect_error('weight gain <= 0 (no /0) -> ORA-20004', v_f2, -20004);

  flock_fcr_details(v_f4, v_feed, v_gain, v_fcr, v_wd, v_status, v_msg);
  chk('details for empty flock: status NO_WEIGHT_DATA, fcr NULL', v_status = 'NO_WEIGHT_DATA' AND v_fcr IS NULL, v_status);
  flock_fcr_details(-1, v_feed, v_gain, v_fcr, v_wd, v_status, v_msg);
  chk('details for invalid id: status FLOCK_NOT_FOUND',           v_status = 'FLOCK_NOT_FOUND', v_status);
END;
/

PROMPT
PROMPT ===== Step 3: GENERATE_WEEKLY_MORTALITY_ALERTS =====
DECLARE
  v_week   DATE := TRUNC(SYSDATE, 'IW') - 7;
  v_ins    NUMBER;
  v_upd    NUMBER;
  v_cur    SYS_REFCURSOR;
  v_f1     NUMBER;
  v_n      NUMBER;

  TYPE t_alert IS RECORD (
    alert_id       mortality_alerts.alert_id%TYPE,
    flock_id       flocks.flock_id%TYPE,
    flock_code     flocks.flock_code%TYPE,
    flock_name     flocks.flock_name%TYPE,
    farm_id        farms.farm_id%TYPE,
    farm_name      farms.farm_name%TYPE,
    shed_id        sheds.shed_id%TYPE,
    shed_code      sheds.shed_code%TYPE,
    shed_name      sheds.shed_name%TYPE,
    period_start   mortality_alerts.period_start%TYPE,
    period_end     mortality_alerts.period_end%TYPE,
    starting_count mortality_alerts.starting_count%TYPE,
    dead_birds     mortality_alerts.dead_birds%TYPE,
    mortality_pct  mortality_alerts.mortality_pct%TYPE,
    threshold_pct  mortality_alerts.threshold_pct%TYPE,
    status         mortality_alerts.status%TYPE
  );
  a t_alert;

  s1 BOOLEAN; s2 BOOLEAN; s3 BOOLEAN; s4 BOOLEAN; s5 BOOLEAN;
  v_start1 NUMBER; v_dead1 NUMBER; v_pct1 NUMBER; v_shed1 VARCHAR2(20); v_status1 VARCHAR2(15);
  v_ps DATE; v_pe DATE;
  v_start3 NUMBER; v_dead3 NUMBER; v_pct3 NUMBER;
  v_start5 NUMBER; v_dead5 NUMBER; v_pct5 NUMBER;

  PROCEDURE chk (p_name IN VARCHAR2, p_ok IN BOOLEAN, p_detail IN VARCHAR2 DEFAULT NULL) IS
  BEGIN
    DBMS_OUTPUT.PUT_LINE(RPAD(p_name, 64) || CASE WHEN p_ok THEN 'PASS' ELSE '*** FAIL ***' END
                         || CASE WHEN p_detail IS NOT NULL THEN '   ' || p_detail END);
  END chk;

  -- reads a cursor and remembers what it holds for the five test flocks
  PROCEDURE scan (p_cur IN OUT SYS_REFCURSOR) IS
  BEGIN
    s1 := FALSE; s2 := FALSE; s3 := FALSE; s4 := FALSE; s5 := FALSE;
    LOOP
      FETCH p_cur INTO a;
      EXIT WHEN p_cur%NOTFOUND;
      IF a.flock_code = 'P4-TEST-001' THEN
        s1 := TRUE; v_start1 := a.starting_count; v_dead1 := a.dead_birds; v_pct1 := a.mortality_pct;
        v_shed1 := a.shed_code; v_status1 := a.status; v_ps := a.period_start; v_pe := a.period_end;
      ELSIF a.flock_code = 'P4-TEST-002' THEN s2 := TRUE;
      ELSIF a.flock_code = 'P4-TEST-003' THEN
        s3 := TRUE; v_start3 := a.starting_count; v_dead3 := a.dead_birds; v_pct3 := a.mortality_pct;
      ELSIF a.flock_code = 'P4-TEST-004' THEN s4 := TRUE;
      ELSIF a.flock_code = 'P4-TEST-005' THEN
        s5 := TRUE; v_start5 := a.starting_count; v_dead5 := a.dead_birds; v_pct5 := a.mortality_pct;
      END IF;
    END LOOP;
    CLOSE p_cur;
  END scan;

  FUNCTION test_alert_rows RETURN NUMBER IS
    v_c NUMBER;
  BEGIN
    SELECT COUNT(*) INTO v_c
      FROM mortality_alerts a2 JOIN flocks f2 ON f2.flock_id = a2.flock_id
     WHERE f2.flock_code LIKE 'P4-TEST-%' AND a2.period_start = v_week;
    RETURN v_c;
  END test_alert_rows;
BEGIN
  SELECT flock_id INTO v_f1 FROM flocks WHERE flock_code = 'P4-TEST-001';

  -- 3a. last week, default threshold 1%
  generate_weekly_mortality_alerts(p_week_start => v_week + 3,        -- any day of the week: it is normalised to Monday
                                   p_threshold_pct => 1,
                                   p_alerts_inserted => v_ins, p_alerts_updated => v_upd, p_result => v_cur);
  scan(v_cur);
  chk('P4-TEST-001 alerted: 885 at start, 13 dead, 1.47%', s1 AND v_start1 = 885 AND v_dead1 = 13 AND v_pct1 = 1.47,
      v_start1 || ' / ' || v_dead1 || ' / ' || v_pct1);
  chk('P4-TEST-001 shed + week + status in the result',    s1 AND v_shed1 = 'P4-TST' AND v_ps = v_week AND v_pe = v_week + 6 AND v_status1 = 'OPEN',
      v_shed1 || ' ' || TO_CHAR(v_ps, 'YYYY-MM-DD') || '..' || TO_CHAR(v_pe, 'YYYY-MM-DD') || ' ' || v_status1);
  chk('P4-TEST-003 alerted: 500 at start, 6 dead, 1.20%',  s3 AND v_start3 = 500 AND v_dead3 = 6 AND v_pct3 = 1.2,
      v_start3 || ' / ' || v_dead3 || ' / ' || v_pct3);
  chk('P4-TEST-002 (exactly 1.00%) NOT alerted',           NOT s2);
  chk('P4-TEST-004 (no mortality records) NOT alerted',    NOT s4);
  chk('exactly 2 alert rows stored for the test flocks',   test_alert_rows = 2, TO_CHAR(test_alert_rows));
  chk('inserted count includes the 2 test alerts',         v_ins >= 2, 'inserted=' || v_ins || ' updated=' || v_upd);

  -- 3b. second run: nothing new, nothing changed
  generate_weekly_mortality_alerts(v_week, 1, v_ins, v_upd, v_cur);
  scan(v_cur);
  chk('re-run: 0 inserted, 0 updated (no duplicates)',     v_ins = 0 AND v_upd = 0, 'inserted=' || v_ins || ' updated=' || v_upd);
  chk('re-run: still exactly 2 alert rows',                test_alert_rows = 2);

  -- 3c. a correction (7 -> 9 dead) updates the SAME alert row
  UPDATE mortality_log SET dead_birds = 9 WHERE flock_id = v_f1 AND log_date = v_week + 3;
  UPDATE flocks        SET current_count = 870 WHERE flock_id = v_f1;
  generate_weekly_mortality_alerts(v_week, 1, v_ins, v_upd, v_cur);
  scan(v_cur);
  chk('after correction: updated, not inserted',           v_ins = 0 AND v_upd >= 1, 'inserted=' || v_ins || ' updated=' || v_upd);
  chk('after correction: 15 dead, 1.69%',                  s1 AND v_dead1 = 15 AND v_pct1 = 1.69, v_dead1 || ' / ' || v_pct1);
  chk('after correction: still exactly 2 alert rows',      test_alert_rows = 2);

  -- 3d. a stricter threshold hides the 1.20% flock; then restore the stored threshold
  generate_weekly_mortality_alerts(v_week, 1.5, v_ins, v_upd, v_cur);
  scan(v_cur);
  chk('threshold 1.5: 1.69% flock listed, 1.20% flock hidden', s1 AND NOT s3);
  generate_weekly_mortality_alerts(v_week, 1, v_ins, v_upd, v_cur);
  scan(v_cur);
  chk('threshold back to 1: both listed again',            s1 AND s3);

  -- 3e. invalid threshold
  BEGIN
    generate_weekly_mortality_alerts(v_week, 0, v_ins, v_upd, v_cur);
    chk('threshold 0 rejected with ORA-20011', FALSE, 'no error raised');
  EXCEPTION
    WHEN OTHERS THEN chk('threshold 0 rejected with ORA-20011', SQLCODE = -20011, SUBSTR(SQLERRM, 1, 90));
  END;

  -- 3f. current week (NULL = this week): P4-TEST-005 has 12 dead TODAY of 800
  generate_weekly_mortality_alerts(NULL, 1, v_ins, v_upd, v_cur);
  scan(v_cur);
  chk('current week: P4-TEST-005 alerted 800 / 12 / 1.5%', s5 AND v_start5 = 800 AND v_dead5 = 12 AND v_pct5 = 1.5,
      v_start5 || ' / ' || v_dead5 || ' / ' || v_pct5);
  chk('current week: last week''s test flocks not listed', NOT s1 AND NOT s3);

  SELECT COUNT(*) INTO v_n FROM mortality_alerts WHERE period_start = TRUNC(SYSDATE, 'IW') AND flock_id IN
         (SELECT flock_id FROM flocks WHERE flock_code = 'P4-TEST-005');
  chk('current week: exactly 1 stored alert row for P4-TEST-005', v_n = 1, TO_CHAR(v_n));
END;
/

PROMPT
PROMPT ===== Step 4: UPCOMING_VACCINATIONS / PRINT_UPCOMING_VACCINATIONS =====
DECLARE
  v_cur SYS_REFCURSOR;
  TYPE t_row IS RECORD (
    farm_id        farms.farm_id%TYPE,
    farm_name      farms.farm_name%TYPE,
    shed_id        sheds.shed_id%TYPE,
    shed_code      sheds.shed_code%TYPE,
    shed_name      sheds.shed_name%TYPE,
    flock_id       flocks.flock_id%TYPE,
    flock_code     flocks.flock_code%TYPE,
    flock_name     flocks.flock_name%TYPE,
    flock_birds    flocks.current_count%TYPE,
    vaccination_id vaccinations.vaccination_id%TYPE,
    vaccine_name   vaccinations.vaccine_name%TYPE,
    disease_target vaccinations.disease_target%TYPE,
    admin_method   vaccinations.method%TYPE,
    due_date       vaccinations.due_date%TYPE,
    days_to_due    NUMBER,
    vacc_status    vaccinations.status%TYPE
  );
  r t_row;
  v_today DATE := TRUNC(SYSDATE);
  v_cnt1 NUMBER; v_cnt2 NUMBER; v_starts1 NUMBER; v_starts2 NUMBER;
  v_prev NUMBER; v_prev_due DATE; v_sorted BOOLEAN; v_days_ok BOOLEAN;
  v_names VARCHAR2(400); v_bad_names NUMBER; v_cnt_all NUMBER;
  v_first_shed VARCHAR2(20); v_seen_shed2_first BOOLEAN;

  PROCEDURE chk (p_name IN VARCHAR2, p_ok IN BOOLEAN, p_detail IN VARCHAR2 DEFAULT NULL) IS
  BEGIN
    DBMS_OUTPUT.PUT_LINE(RPAD(p_name, 64) || CASE WHEN p_ok THEN 'PASS' ELSE '*** FAIL ***' END
                         || CASE WHEN p_detail IS NOT NULL THEN '   ' || p_detail END);
  END chk;
BEGIN
  -- 4a. default window: today .. today + 7
  upcoming_vaccinations(7, NULL, v_cur);
  v_cnt1 := 0; v_cnt2 := 0; v_starts1 := 0; v_starts2 := 0; v_prev := NULL; v_prev_due := NULL;
  v_sorted := TRUE; v_days_ok := TRUE; v_names := NULL; v_bad_names := 0; v_cnt_all := 0;
  LOOP
    FETCH v_cur INTO r;
    EXIT WHEN v_cur%NOTFOUND;
    v_cnt_all := v_cnt_all + 1;
    IF v_prev IS NULL OR v_prev <> r.shed_id THEN
      IF r.shed_code = 'P4-TST'  THEN v_starts1 := v_starts1 + 1; END IF;
      IF r.shed_code = 'P4-TST2' THEN v_starts2 := v_starts2 + 1; END IF;
      v_prev_due := NULL;
    END IF;
    v_prev := r.shed_id;
    IF r.shed_code IN ('P4-TST', 'P4-TST2') THEN
      IF v_cnt1 + v_cnt2 = 0 THEN v_first_shed := r.shed_code; END IF;
      IF r.shed_code = 'P4-TST'  THEN v_cnt1 := v_cnt1 + 1; ELSE v_cnt2 := v_cnt2 + 1; END IF;
      IF v_prev_due IS NOT NULL AND r.due_date < v_prev_due THEN v_sorted := FALSE; END IF;
      v_prev_due := r.due_date;
      IF r.days_to_due <> r.due_date - v_today THEN v_days_ok := FALSE; END IF;
      v_names := v_names || SUBSTR(r.vaccine_name, 12, 1) || ' ';
      IF r.vacc_status <> 'SCHEDULED' THEN v_bad_names := v_bad_names + 1; END IF;
    END IF;
  END LOOP;
  CLOSE v_cur;

  chk('shed 1 returns exactly A, B, C (3 rows)',            v_cnt1 = 3, 'rows=' || v_cnt1 || ' vaccines: ' || v_names);
  chk('excluded: D (+8d), E (yesterday), F (cancelled), G (completed)', v_cnt1 = 3 AND INSTR(v_names, 'D') = 0
      AND INSTR(v_names, 'E') = 0 AND INSTR(v_names, 'F') = 0 AND INSTR(v_names, 'G') = 0);
  chk('shed 2 returns its 1 vaccine (H)',                   v_cnt2 = 1 AND INSTR(v_names, 'H') > 0, 'rows=' || v_cnt2);
  chk('grouped by shed: each shed forms ONE contiguous block', v_starts1 = 1 AND v_starts2 = 1, v_starts1 || ' / ' || v_starts2);
  chk('shed order: P4-TST before P4-TST2',                  v_first_shed = 'P4-TST', v_first_shed);
  chk('due dates ascending inside a shed',                  v_sorted);
  chk('days_to_due = due_date - today',                     v_days_ok);
  chk('only SCHEDULED rows returned',                       v_bad_names = 0);

  -- 4b. window length
  upcoming_vaccinations(1, NULL, v_cur);
  v_cnt1 := 0;
  LOOP FETCH v_cur INTO r; EXIT WHEN v_cur%NOTFOUND;
    IF r.shed_code IN ('P4-TST', 'P4-TST2') THEN v_cnt1 := v_cnt1 + 1; END IF;
  END LOOP; CLOSE v_cur;
  chk('p_days = 1: A (today) and H (tomorrow) only',        v_cnt1 = 2, 'rows=' || v_cnt1);

  -- 4c. explicit start date: window +8 .. +9 contains only D
  upcoming_vaccinations(1, v_today + 8, v_cur);
  v_cnt1 := 0; v_names := NULL;
  LOOP FETCH v_cur INTO r; EXIT WHEN v_cur%NOTFOUND;
    IF r.shed_code IN ('P4-TST', 'P4-TST2') THEN v_cnt1 := v_cnt1 + 1; v_names := v_names || SUBSTR(r.vaccine_name, 12, 1); END IF;
  END LOOP; CLOSE v_cur;
  chk('p_from_date = today+8, p_days = 1: only D',          v_cnt1 = 1 AND v_names = 'D', 'rows=' || v_cnt1 || ' ' || v_names);

  -- 4d. no vaccinations due far in the future -> empty cursor, no error
  upcoming_vaccinations(7, v_today + 3000, v_cur);
  v_cnt_all := 0;
  LOOP FETCH v_cur INTO r; EXIT WHEN v_cur%NOTFOUND; v_cnt_all := v_cnt_all + 1; END LOOP; CLOSE v_cur;
  chk('nothing due -> empty cursor (0 rows), no error',     v_cnt_all = 0, 'rows=' || v_cnt_all);

  -- 4e. invalid p_days
  BEGIN
    upcoming_vaccinations(0, NULL, v_cur);
    chk('p_days = 0 rejected with ORA-20021', FALSE, 'no error raised');
  EXCEPTION WHEN OTHERS THEN chk('p_days = 0 rejected with ORA-20021', SQLCODE = -20021, SUBSTR(SQLERRM, 1, 80)); END;
  BEGIN
    upcoming_vaccinations(91, NULL, v_cur);
    chk('p_days = 91 rejected with ORA-20021', FALSE, 'no error raised');
  EXCEPTION WHEN OTHERS THEN chk('p_days = 91 rejected with ORA-20021', SQLCODE = -20021, SUBSTR(SQLERRM, 1, 80)); END;
END;
/

PROMPT
PROMPT ===== Step 4f: console report from the explicit-cursor procedure (look at the shed grouping) =====
BEGIN
  print_upcoming_vaccinations(7);
END;
/
PROMPT
PROMPT ===== Step 4g: empty case (nothing due 3000 days from now) =====
BEGIN
  print_upcoming_vaccinations(7, TRUNC(SYSDATE) + 3000);
END;
/

PROMPT
PROMPT ===== Step 5: keep or roll back =====
BEGIN
  IF UPPER('&keep_test_data') = 'Y' THEN
    COMMIT;
    DBMS_OUTPUT.PUT_LINE('KEEP_TEST_DATA = Y -> test data COMMITTED. Run 05_cleanup_test_data.sql when you are done.');
  ELSE
    ROLLBACK;
    DBMS_OUTPUT.PUT_LINE('KEEP_TEST_DATA = N -> everything rolled back.');
  END IF;
END;
/

PROMPT
PROMPT ===== Step 6: verify the final state =====
DECLARE
  v_n NUMBER;
BEGIN
  SELECT COUNT(*) INTO v_n FROM flocks WHERE flock_code LIKE 'P4-TEST-%';
  IF UPPER('&keep_test_data') = 'Y' THEN
    DBMS_OUTPUT.PUT_LINE(v_n || ' test flock(s) kept (expected 6).');
  ELSIF v_n = 0 THEN
    DBMS_OUTPUT.PUT_LINE('ROLLBACK VERIFIED: no test rows remain; your data is unchanged.');
  ELSE
    DBMS_OUTPUT.PUT_LINE('WARNING: ' || v_n || ' test flock(s) remain (auto-commit was probably ON). Run 05_cleanup_test_data.sql.');
  END IF;
END;
/

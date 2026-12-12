-- =====================================================================
-- 03_vaccination_schedule_cursor.sql  |  Phase 4 / Feature C - Vaccinations due in the next N days, by shed
-- Run as POULTRY (Run Script / F5). Safe to re-run: CREATE OR REPLACE only.
-- Creates:  UPCOMING_VACCINATIONS        (procedure) - opens a REF CURSOR ordered farm > shed > date (used by Spring)
--           PRINT_UPCOMING_VACCINATIONS  (procedure) - explicit FETCH / %NOTFOUND / CLOSE loop that prints a
--                                                      shed-by-shed report with DBMS_OUTPUT (for SQL Developer)
--
-- NO TABLE CHANGES. Reads VACCINATIONS + FLOCKS + SHEDS + FARMS.
--
-- DEFINITIONS
--   window  = from p_from_date (NULL = today on the DB server) through p_from_date + p_days, BOTH ends inclusive
--             (default 7 days => 8 calendar days: today + the next 7). Spring passes the JVM's local date,
--             so the window follows YOUR calendar even if the DB server clock is in another time zone.
--   rows    = VACCINATIONS.status = 'SCHEDULED' (work still to do) - same rule as the existing
--             GET /api/vaccinations/upcoming endpoint. COMPLETED / MISSED / CANCELLED rows are not "upcoming".
--             To list other statuses too, change the one status predicate in UPCOMING_VACCINATIONS.
--   order   = farm name, shed code, due date, flock code, vaccine name
--   p_days  = 1..90 (same limit as the existing endpoint), otherwise ORA-20021
-- =====================================================================

CREATE OR REPLACE PROCEDURE upcoming_vaccinations (
  p_days      IN  NUMBER DEFAULT 7,
  p_from_date IN  DATE   DEFAULT NULL,
  p_result    OUT SYS_REFCURSOR
) AS
  v_from DATE;
  v_to   DATE;
BEGIN
  IF p_days IS NULL OR p_days < 1 OR p_days > 90 THEN
    RAISE_APPLICATION_ERROR(-20021, 'p_days must be between 1 and 90.');
  END IF;

  v_from := TRUNC(NVL(p_from_date, SYSDATE));
  v_to   := v_from + p_days;

  OPEN p_result FOR
    SELECT fm.farm_id,
           fm.farm_name,
           s.shed_id,
           s.shed_code,
           s.shed_name,
           f.flock_id,
           f.flock_code,
           f.flock_name,
           f.current_count          AS flock_birds,
           v.vaccination_id,
           v.vaccine_name,
           v.disease_target,
           v.method                 AS admin_method,
           v.due_date,
           TRUNC(v.due_date) - v_from AS days_to_due,
           v.status                 AS vacc_status
      FROM vaccinations v
      JOIN flocks f  ON f.flock_id = v.flock_id
      JOIN sheds  s  ON s.shed_id  = f.shed_id
      JOIN farms  fm ON fm.farm_id = s.farm_id
     WHERE v.due_date >= v_from
       AND v.due_date <  v_to + 1
       AND v.status = 'SCHEDULED'
     ORDER BY fm.farm_name, s.shed_code, v.due_date, f.flock_code, v.vaccine_name;
END upcoming_vaccinations;
/
SHOW ERRORS

CREATE OR REPLACE PROCEDURE print_upcoming_vaccinations (
  p_days      IN NUMBER DEFAULT 7,
  p_from_date IN DATE   DEFAULT NULL
) AS
  l_cur        SYS_REFCURSOR;

  -- one record shaped exactly like the SELECT list of UPCOMING_VACCINATIONS (same order)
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
  r            t_row;

  v_from       DATE;
  v_to         DATE;
  v_prev_shed  NUMBER := NULL;
  v_rows       PLS_INTEGER := 0;
  v_sheds      PLS_INTEGER := 0;
BEGIN
  v_from := TRUNC(NVL(p_from_date, SYSDATE));
  v_to   := v_from + p_days;

  upcoming_vaccinations(p_days, p_from_date, l_cur);   -- opens the cursor (raises ORA-20021 for a bad p_days)

  DBMS_OUTPUT.PUT_LINE('Vaccinations due ' || TO_CHAR(v_from, 'DD-Mon-YYYY') || ' to '
                       || TO_CHAR(v_to, 'DD-Mon-YYYY') || ' (status SCHEDULED), grouped by shed');
  DBMS_OUTPUT.PUT_LINE(RPAD('=', 90, '='));

  LOOP
    FETCH l_cur INTO r;
    EXIT WHEN l_cur%NOTFOUND;

    v_rows := l_cur%ROWCOUNT;

    -- control break: a new shed starts a new group
    IF v_prev_shed IS NULL OR v_prev_shed <> r.shed_id THEN
      v_sheds := v_sheds + 1;
      v_prev_shed := r.shed_id;
      DBMS_OUTPUT.PUT_LINE(CHR(10) || r.farm_name || ' / ' || r.shed_code || ' - ' || r.shed_name);
    END IF;

    DBMS_OUTPUT.PUT_LINE('   ' || TO_CHAR(r.due_date, 'DD-Mon-YYYY')
                         || '  ' || RPAD(CASE WHEN r.days_to_due = 0 THEN 'today'
                                             ELSE 'in ' || TO_CHAR(r.days_to_due) || ' d' END, 8)
                         || RPAD(r.vaccine_name, 28)
                         || RPAD(r.flock_code, 16)
                         || RPAD(NVL(r.admin_method, '-'), 16)
                         || r.vacc_status);
  END LOOP;
  CLOSE l_cur;

  IF v_rows = 0 THEN
    DBMS_OUTPUT.PUT_LINE('No vaccinations are due in this period.');
  ELSE
    DBMS_OUTPUT.PUT_LINE(CHR(10) || v_rows || ' vaccination(s) across ' || v_sheds || ' shed(s).');
  END IF;
END print_upcoming_vaccinations;
/
SHOW ERRORS

SELECT object_name, object_type, status
  FROM user_objects
 WHERE object_name IN ('UPCOMING_VACCINATIONS', 'PRINT_UPCOMING_VACCINATIONS')
 ORDER BY object_name;

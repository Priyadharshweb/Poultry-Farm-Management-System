-- =====================================================================
-- 00_phase4_precheck.sql  |  Phase 4 - READ-ONLY pre-check
-- Run as POULTRY (Run Script / F5). Changes NOTHING: only SELECTs.
-- Purpose: prove the columns Phase 4 relies on really exist in YOUR database,
--          show how much data is available, and warn if an object name is taken.
-- =====================================================================
SET LINESIZE 200
SET PAGESIZE 200
COLUMN table_name  FORMAT A20
COLUMN column_name FORMAT A22
COLUMN object_name FORMAT A34
COLUMN object_type FORMAT A12
COLUMN what        FORMAT A34

PROMPT
PROMPT === 1. Required columns (expect every row = OK; any MISSING must be fixed first) ===
WITH req (table_name, column_name) AS (
  SELECT 'FLOCKS','FLOCK_ID' FROM dual UNION ALL
  SELECT 'FLOCKS','FLOCK_CODE' FROM dual UNION ALL
  SELECT 'FLOCKS','FLOCK_NAME' FROM dual UNION ALL
  SELECT 'FLOCKS','SHED_ID' FROM dual UNION ALL
  SELECT 'FLOCKS','INITIAL_COUNT' FROM dual UNION ALL
  SELECT 'FLOCKS','CURRENT_COUNT' FROM dual UNION ALL
  SELECT 'FLOCKS','CHICK_WEIGHT_KG' FROM dual UNION ALL
  SELECT 'FLOCKS','START_DATE' FROM dual UNION ALL
  SELECT 'FLOCKS','END_DATE' FROM dual UNION ALL
  SELECT 'FLOCKS','STATUS' FROM dual UNION ALL
  SELECT 'SHEDS','SHED_ID' FROM dual UNION ALL
  SELECT 'SHEDS','FARM_ID' FROM dual UNION ALL
  SELECT 'SHEDS','SHED_CODE' FROM dual UNION ALL
  SELECT 'SHEDS','SHED_NAME' FROM dual UNION ALL
  SELECT 'FARMS','FARM_ID' FROM dual UNION ALL
  SELECT 'FARMS','FARM_NAME' FROM dual UNION ALL
  SELECT 'FLOCK_WEIGHTS','FLOCK_ID' FROM dual UNION ALL
  SELECT 'FLOCK_WEIGHTS','WEIGH_DATE' FROM dual UNION ALL
  SELECT 'FLOCK_WEIGHTS','AVG_WEIGHT_KG' FROM dual UNION ALL
  SELECT 'FEED_ISSUES','FLOCK_ID' FROM dual UNION ALL
  SELECT 'FEED_ISSUES','ISSUE_DATE' FROM dual UNION ALL
  SELECT 'FEED_ISSUES','QUANTITY_KG' FROM dual UNION ALL
  SELECT 'MORTALITY_LOG','FLOCK_ID' FROM dual UNION ALL
  SELECT 'MORTALITY_LOG','LOG_DATE' FROM dual UNION ALL
  SELECT 'MORTALITY_LOG','DEAD_BIRDS' FROM dual UNION ALL
  SELECT 'BIRD_SALES','FLOCK_ID' FROM dual UNION ALL
  SELECT 'BIRD_SALES','SALE_DATE' FROM dual UNION ALL
  SELECT 'BIRD_SALES','QUANTITY' FROM dual UNION ALL
  SELECT 'BIRD_SALES','AVG_WEIGHT_KG' FROM dual UNION ALL
  SELECT 'MORTALITY_ALERTS','ALERT_ID' FROM dual UNION ALL
  SELECT 'MORTALITY_ALERTS','FLOCK_ID' FROM dual UNION ALL
  SELECT 'MORTALITY_ALERTS','PERIOD_START' FROM dual UNION ALL
  SELECT 'MORTALITY_ALERTS','PERIOD_END' FROM dual UNION ALL
  SELECT 'MORTALITY_ALERTS','STARTING_COUNT' FROM dual UNION ALL
  SELECT 'MORTALITY_ALERTS','DEAD_BIRDS' FROM dual UNION ALL
  SELECT 'MORTALITY_ALERTS','MORTALITY_PCT' FROM dual UNION ALL
  SELECT 'MORTALITY_ALERTS','THRESHOLD_PCT' FROM dual UNION ALL
  SELECT 'MORTALITY_ALERTS','STATUS' FROM dual UNION ALL
  SELECT 'VACCINATIONS','VACCINATION_ID' FROM dual UNION ALL
  SELECT 'VACCINATIONS','FLOCK_ID' FROM dual UNION ALL
  SELECT 'VACCINATIONS','VACCINE_NAME' FROM dual UNION ALL
  SELECT 'VACCINATIONS','DISEASE_TARGET' FROM dual UNION ALL
  SELECT 'VACCINATIONS','METHOD' FROM dual UNION ALL
  SELECT 'VACCINATIONS','DUE_DATE' FROM dual UNION ALL
  SELECT 'VACCINATIONS','STATUS' FROM dual
)
SELECT r.table_name, r.column_name,
       CASE WHEN c.column_name IS NULL THEN 'MISSING' ELSE 'OK' END AS check_result
  FROM req r
  LEFT JOIN user_tab_columns c
         ON c.table_name = r.table_name AND c.column_name = r.column_name
 ORDER BY check_result, r.table_name, r.column_name;

PROMPT
PROMPT === 2. Row counts of the tables Phase 4 reads (0 = that feature has no data to work on yet) ===
SELECT 'FLOCKS'           AS what, COUNT(*) AS row_count FROM flocks
UNION ALL SELECT 'FLOCK_WEIGHTS',    COUNT(*) FROM flock_weights
UNION ALL SELECT 'FEED_ISSUES',      COUNT(*) FROM feed_issues
UNION ALL SELECT 'MORTALITY_LOG',    COUNT(*) FROM mortality_log
UNION ALL SELECT 'BIRD_SALES',       COUNT(*) FROM bird_sales
UNION ALL SELECT 'MORTALITY_ALERTS', COUNT(*) FROM mortality_alerts
UNION ALL SELECT 'VACCINATIONS',     COUNT(*) FROM vaccinations;

PROMPT
PROMPT === 3. Do the Phase 4 object names already exist? (expect "no rows selected" on a first run) ===
SELECT object_name, object_type, status
  FROM user_objects
 WHERE object_name IN ('FEED_CONVERSION_RATIO', 'FLOCK_FCR_DETAILS',
                       'GENERATE_WEEKLY_MORTALITY_ALERTS',
                       'UPCOMING_VACCINATIONS', 'PRINT_UPCOMING_VACCINATIONS')
 ORDER BY object_name;

PROMPT
PROMPT === 4. Leftover Phase 4 test data from a previous run? (expect "no rows selected") ===
SELECT flock_code FROM flocks WHERE flock_code LIKE 'P4-TEST-%'
UNION ALL
SELECT shed_code  FROM sheds  WHERE shed_code = 'P4-TST';

PROMPT
PROMPT === 5. Server date vs. your local date (Spring passes YOUR local date to the procedures) ===
SELECT TO_CHAR(SYSDATE, 'YYYY-MM-DD HH24:MI:SS') AS db_server_time,
       SESSIONTIMEZONE                            AS session_timezone
  FROM dual;

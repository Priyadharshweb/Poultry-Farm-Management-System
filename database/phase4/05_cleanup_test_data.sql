-- =====================================================================
-- 05_cleanup_test_data.sql  |  Removes ONLY what 04_plsql_tests.sql (KEEP_TEST_DATA = Y) created:
--   flocks whose code starts with P4-TEST-, their child rows, and sheds whose code starts with P4-TST.
-- Nothing else is touched. Safe to run repeatedly.
-- =====================================================================
SET SERVEROUTPUT ON
BEGIN
  DELETE FROM mortality_alerts WHERE flock_id IN (SELECT flock_id FROM flocks WHERE flock_code LIKE 'P4-TEST-%');
  DELETE FROM mortality_log    WHERE flock_id IN (SELECT flock_id FROM flocks WHERE flock_code LIKE 'P4-TEST-%');
  DELETE FROM vaccinations     WHERE flock_id IN (SELECT flock_id FROM flocks WHERE flock_code LIKE 'P4-TEST-%');
  DELETE FROM feed_issues      WHERE flock_id IN (SELECT flock_id FROM flocks WHERE flock_code LIKE 'P4-TEST-%');
  DELETE FROM flock_weights    WHERE flock_id IN (SELECT flock_id FROM flocks WHERE flock_code LIKE 'P4-TEST-%');
  DELETE FROM bird_sales       WHERE flock_id IN (SELECT flock_id FROM flocks WHERE flock_code LIKE 'P4-TEST-%');
  DELETE FROM flocks WHERE flock_code LIKE 'P4-TEST-%';
  DELETE FROM sheds  WHERE shed_code  LIKE 'P4-TST%';
  COMMIT;
  DBMS_OUTPUT.PUT_LINE('Phase 4 test data removed.');
END;
/
-- Expect: 0 and 0
SELECT (SELECT COUNT(*) FROM flocks WHERE flock_code LIKE 'P4-TEST-%') AS test_flocks_left,
       (SELECT COUNT(*) FROM sheds  WHERE shed_code  LIKE 'P4-TST%')    AS test_sheds_left
  FROM dual;

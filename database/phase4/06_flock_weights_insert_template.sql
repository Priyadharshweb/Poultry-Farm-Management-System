-- =====================================================================
-- 06_flock_weights_insert_template.sql  |  OPTIONAL - add REAL bird weigh-ins so FCR can be calculated
-- Why: FLOCK_WEIGHTS exists in your schema but the Spring Boot app has no API/screen for it yet,
--      so weigh-ins can only be entered with SQL. FCR needs at least one row per flock.
-- Adds ONE row per run. Edit the four values marked <-- EDIT, run, then check the result query.
-- =====================================================================
-- 1. find the flock code (broiler flocks are the ones where FCR matters most)
SELECT f.flock_code, f.flock_name, f.bird_type, f.start_date, f.current_count
  FROM flocks f
 WHERE f.status = 'ACTIVE'
 ORDER BY f.flock_code;

-- 2. insert one weigh-in (0 rows inserted = the flock code does not exist)
INSERT INTO flock_weights (flock_id, weigh_date, sample_size, avg_weight_kg)
SELECT flock_id,
       TRUNC(SYSDATE),          -- <-- EDIT weigh date (e.g. DATE '2026-12-04')
       50,                      -- <-- EDIT number of birds weighed
       1.250                    -- <-- EDIT average live weight per bird, kg
  FROM flocks
 WHERE flock_code = 'EDIT-ME';  -- <-- EDIT flock code from step 1
-- COMMIT;                      -- remove the leading -- once the INSERT reported "1 row inserted"

-- 3. result (needs feed issued to that flock up to the weigh date, via the Feed Issues page)
-- SELECT flock_code, feed_conversion_ratio(flock_id) AS fcr FROM flocks WHERE flock_code = 'EDIT-ME';

-- =====================================================================
-- 01_fcr_function.sql  |  Phase 4 / Feature A - Feed Conversion Ratio
-- Run as POULTRY (Run Script / F5). Safe to re-run: CREATE OR REPLACE only.
-- Creates:  FLOCK_FCR_DETAILS (procedure)  - does the calculation, never raises for missing data
--           FEED_CONVERSION_RATIO (function) - returns the FCR, raises ORA-2000x when it cannot
--
-- DEFINITION (every input below is an existing column; nothing is invented)
--   weigh-in     = latest row of FLOCK_WEIGHTS for the flock (weigh_date, avg_weight_kg)
--   total feed   = SUM(FEED_ISSUES.quantity_kg) issued up to and including that weigh date
--                  (feed after the last weigh-in is excluded - there is no weight to match it)
--   birds alive  = FLOCKS.initial_count - deaths (MORTALITY_LOG) - birds sold (BIRD_SALES)
--                  all counted up to the weigh date
--   weight gain  = birds alive x avg_weight_kg                 (live weight on hand)
--                + SUM(sold quantity x BIRD_SALES.avg_weight_kg) (weight already sold; rows with no weight skipped)
--                - initial_count x FLOCKS.chick_weight_kg        (placement weight)
--   FCR          = total feed / weight gain, rounded to 2 decimals
-- Status codes returned by the procedure / error numbers raised by the function:
--   OK                -> FCR returned
--   FLOCK_NOT_FOUND   -> ORA-20001  (also NULL flock id)
--   NO_WEIGHT_DATA    -> ORA-20002  (no FLOCK_WEIGHTS row for the flock)
--   NO_FEED_DATA      -> ORA-20003  (no feed issued up to the latest weigh-in)
--   NON_POSITIVE_GAIN -> ORA-20004  (weight gain <= 0, so FCR would be meaningless / divide by zero)
-- =====================================================================

CREATE OR REPLACE PROCEDURE flock_fcr_details (
  p_flock_id   IN  NUMBER,
  o_feed_kg    OUT NUMBER,
  o_gain_kg    OUT NUMBER,
  o_fcr        OUT NUMBER,
  o_weigh_date OUT DATE,
  o_status     OUT VARCHAR2,
  o_message    OUT VARCHAR2
) AS
  v_flock_code  flocks.flock_code%TYPE;
  v_initial     flocks.initial_count%TYPE;
  v_chick_kg    flocks.chick_weight_kg%TYPE;
  v_avg_kg      flock_weights.avg_weight_kg%TYPE;
  v_dead        NUMBER;
  v_sold        NUMBER;
  v_sold_kg     NUMBER;
  v_unweighed   NUMBER;
  v_alive       NUMBER;
BEGIN
  o_feed_kg    := NULL;
  o_gain_kg    := NULL;
  o_fcr        := NULL;
  o_weigh_date := NULL;
  o_status     := NULL;
  o_message    := NULL;

  -- 1. the flock must exist (a NULL id matches no row and is reported the same way)
  BEGIN
    SELECT flock_code, initial_count, chick_weight_kg
      INTO v_flock_code, v_initial, v_chick_kg
      FROM flocks
     WHERE flock_id = p_flock_id;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      o_status  := 'FLOCK_NOT_FOUND';
      o_message := 'Flock ' || NVL(TO_CHAR(p_flock_id), 'NULL') || ' does not exist.';
      RETURN;
  END;

  -- 2. latest weigh-in (FLOCK_WEIGHTS is unique per flock + date, so this is one row)
  BEGIN
    SELECT w.weigh_date, w.avg_weight_kg
      INTO o_weigh_date, v_avg_kg
      FROM flock_weights w
     WHERE w.flock_id = p_flock_id
       AND w.weigh_date = (SELECT MAX(w2.weigh_date)
                             FROM flock_weights w2
                            WHERE w2.flock_id = p_flock_id);
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      o_status  := 'NO_WEIGHT_DATA';
      o_message := 'Flock ' || v_flock_code || ' has no bird weigh-in (FLOCK_WEIGHTS) records, '
                   || 'so weight gain and FCR cannot be calculated.';
      RETURN;
  END;

  -- 3. feed issued up to the weigh date (NVL: no rows -> 0, never NULL)
  SELECT NVL(SUM(quantity_kg), 0)
    INTO o_feed_kg
    FROM feed_issues
   WHERE flock_id = p_flock_id
     AND issue_date < o_weigh_date + 1;

  IF o_feed_kg <= 0 THEN
    o_status  := 'NO_FEED_DATA';
    o_message := 'Flock ' || v_flock_code || ' has no feed issued up to its latest weigh-in on '
                 || TO_CHAR(o_weigh_date, 'DD-Mon-YYYY') || '.';
    RETURN;
  END IF;

  -- 4. birds lost / sold up to the weigh date
  SELECT NVL(SUM(dead_birds), 0)
    INTO v_dead
    FROM mortality_log
   WHERE flock_id = p_flock_id
     AND log_date < o_weigh_date + 1;

  SELECT NVL(SUM(quantity), 0),
         NVL(SUM(CASE WHEN avg_weight_kg IS NOT NULL THEN quantity * avg_weight_kg END), 0),
         NVL(SUM(CASE WHEN avg_weight_kg IS NULL THEN 1 ELSE 0 END), 0)
    INTO v_sold, v_sold_kg, v_unweighed
    FROM bird_sales
   WHERE flock_id = p_flock_id
     AND sale_date < o_weigh_date + 1;

  v_alive := GREATEST(v_initial - v_dead - v_sold, 0);

  -- 5. weight gain and FCR
  o_gain_kg := ROUND(v_alive * v_avg_kg + v_sold_kg - v_initial * v_chick_kg, 3);

  IF o_gain_kg <= 0 THEN
    o_status  := 'NON_POSITIVE_GAIN';
    o_message := 'Flock ' || v_flock_code || ' shows no live weight gain at its latest weigh-in on '
                 || TO_CHAR(o_weigh_date, 'DD-Mon-YYYY') || ' (' || TO_CHAR(o_gain_kg) || ' kg), '
                 || 'so FCR cannot be calculated. Check the weigh-in and the chick placement weight.';
    RETURN;
  END IF;

  o_fcr     := ROUND(o_feed_kg / o_gain_kg, 2);
  o_status  := 'OK';
  o_message := 'FCR = ' || TO_CHAR(o_feed_kg) || ' kg feed / ' || TO_CHAR(o_gain_kg)
               || ' kg weight gain, using the weigh-in of ' || TO_CHAR(o_weigh_date, 'DD-Mon-YYYY') || '.';
  IF v_unweighed > 0 THEN
    o_message := o_message || ' Note: ' || TO_CHAR(v_unweighed)
                 || ' bird sale record(s) have no average weight and were left out of the weight gain.';
  END IF;
END flock_fcr_details;
/
SHOW ERRORS

CREATE OR REPLACE FUNCTION feed_conversion_ratio (
  p_flock_id IN NUMBER
) RETURN NUMBER AS
  v_feed    NUMBER;
  v_gain    NUMBER;
  v_fcr     NUMBER;
  v_weigh   DATE;
  v_status  VARCHAR2(30);
  v_message VARCHAR2(1000);
BEGIN
  flock_fcr_details(p_flock_id, v_feed, v_gain, v_fcr, v_weigh, v_status, v_message);

  IF v_status = 'OK' THEN
    RETURN v_fcr;
  END IF;

  RAISE_APPLICATION_ERROR(
    CASE v_status
      WHEN 'FLOCK_NOT_FOUND' THEN -20001
      WHEN 'NO_WEIGHT_DATA'  THEN -20002
      WHEN 'NO_FEED_DATA'    THEN -20003
      ELSE                        -20004
    END,
    v_message);
END feed_conversion_ratio;
/
SHOW ERRORS

-- Both objects must be VALID (expect two rows, STATUS = VALID)
SELECT object_name, object_type, status
  FROM user_objects
 WHERE object_name IN ('FLOCK_FCR_DETAILS', 'FEED_CONVERSION_RATIO')
 ORDER BY object_name;

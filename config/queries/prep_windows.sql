-- ShrinkSmart prep-window dimension
-- @param target_schema STRING = pub_demos.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.prep_windows')
ORDER BY startHour

-- ShrinkSmart prep-window dimension
-- @param target_schema STRING = cchang_demo.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.prep_windows')
ORDER BY startHour

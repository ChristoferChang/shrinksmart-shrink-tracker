-- ShrinkSmart yield tracking
-- @param target_schema STRING = pub_demos.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.yield_tracks')
ORDER BY department_id, item

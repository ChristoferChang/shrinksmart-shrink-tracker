-- ShrinkSmart fresh-department item catalog
-- @param target_schema STRING = pub_demos.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.fresh_items')
ORDER BY department_id, name

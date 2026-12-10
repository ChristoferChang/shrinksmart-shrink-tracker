-- ShrinkSmart query: `dept_leads`
-- @param target_schema STRING = pub_demos.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.dept_leads')
ORDER BY department_id

-- ShrinkSmart cut/replenishment schedules
-- @param target_schema STRING = cchang_demo.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.schedules')
ORDER BY department_id, readyByHour

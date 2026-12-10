-- ShrinkSmart query: `agentic_alerts`
-- @param target_schema STRING = cchang_demo.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.agentic_alerts')
ORDER BY store_id, id

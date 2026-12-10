-- ShrinkSmart query: `agentic_alerts`
-- @param target_schema STRING = pub_demos.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.agentic_alerts')
ORDER BY store_id, id

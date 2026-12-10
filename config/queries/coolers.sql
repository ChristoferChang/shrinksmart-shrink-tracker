-- ShrinkSmart query: `coolers`
-- @param target_schema STRING = cchang_demo.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.coolers')
ORDER BY store_id, id

-- ShrinkSmart query: `suppliers`
-- @param target_schema STRING = cchang_demo.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.suppliers')
ORDER BY id

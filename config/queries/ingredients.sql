-- ShrinkSmart query: `ingredients`
-- @param target_schema STRING = cchang_demo.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.ingredients')
ORDER BY id

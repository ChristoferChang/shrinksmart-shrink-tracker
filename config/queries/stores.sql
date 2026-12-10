-- ShrinkSmart store dimension
-- @param target_schema STRING = cchang_demo.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.stores')
ORDER BY id

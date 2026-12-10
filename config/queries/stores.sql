-- ShrinkSmart store dimension
-- @param target_schema STRING = pub_demos.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.stores')
ORDER BY id

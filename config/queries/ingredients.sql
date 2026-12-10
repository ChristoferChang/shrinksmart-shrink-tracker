-- ShrinkSmart query: `ingredients`
-- @param target_schema STRING = pub_demos.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.ingredients')
ORDER BY id

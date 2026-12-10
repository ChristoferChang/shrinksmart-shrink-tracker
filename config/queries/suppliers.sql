-- ShrinkSmart query: `suppliers`
-- @param target_schema STRING = pub_demos.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.suppliers')
ORDER BY id

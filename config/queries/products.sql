-- ShrinkSmart query: `products`
-- @param target_schema STRING = pub_demos.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.products')

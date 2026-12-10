-- ShrinkSmart Center Store packaged goods
-- @param target_schema STRING = pub_demos.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.center_products')
ORDER BY id

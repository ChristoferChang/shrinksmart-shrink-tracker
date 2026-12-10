-- ShrinkSmart Center Store packaged goods
-- @param target_schema STRING = cchang_demo.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.center_products')
ORDER BY id

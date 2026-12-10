-- ShrinkSmart query: `markdown_items`
-- @param target_schema STRING = pub_demos.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.markdown_items')
ORDER BY id

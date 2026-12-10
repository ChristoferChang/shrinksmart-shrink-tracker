-- ShrinkSmart query: `markdown_outcomes`
-- @param target_schema STRING = pub_demos.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.markdown_outcomes')
ORDER BY item_id, markdown_pct

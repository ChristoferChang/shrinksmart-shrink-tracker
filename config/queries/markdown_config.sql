-- ShrinkSmart markdown tier config (single row; nested per-department defaults + item overrides)
-- @param target_schema STRING = cchang_demo.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.markdown_config')
LIMIT 1

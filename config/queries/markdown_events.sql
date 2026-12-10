-- ShrinkSmart markdown event ledger, all stores (~215 KB, under the 1 MB analytics event cap)
-- @param target_schema STRING = cchang_demo.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.markdown_events')
ORDER BY timestamp

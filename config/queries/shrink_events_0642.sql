-- ShrinkSmart shrink events, store-0642 (Tampa; runs 1.15x baseline volume)
-- @param target_schema STRING = cchang_demo.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.shrink_events')
WHERE store_id = 'store-0642'
ORDER BY timestamp

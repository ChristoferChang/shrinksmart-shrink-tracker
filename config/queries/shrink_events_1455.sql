-- ShrinkSmart shrink events, store-1455 (Orlando; runs 0.85x baseline volume)
-- @param target_schema STRING = pub_demos.shrinksmart
SELECT *
FROM IDENTIFIER(:target_schema || '.shrink_events')
WHERE store_id = 'store-1455'
ORDER BY timestamp

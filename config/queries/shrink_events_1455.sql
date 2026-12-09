-- ShrinkSmart shrink events, Publix #1455 (Orlando; runs 0.85x baseline volume)
SELECT *
FROM pub_demos.shrinksmart.shrink_events
WHERE store_id = 'store-1455'
ORDER BY timestamp

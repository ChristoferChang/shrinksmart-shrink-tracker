-- ShrinkSmart shrink events, Publix #0642 (Tampa; runs 1.15x baseline volume)
SELECT *
FROM pub_demos.shrinksmart.shrink_events
WHERE store_id = 'store-0642'
ORDER BY timestamp

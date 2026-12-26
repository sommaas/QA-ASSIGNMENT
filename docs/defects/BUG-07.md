# BUG-07 — Catalog: the price range slider does not limit the list; products below the minimum and above the maximum stay in the list, also with the default range 1 to 100

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-07 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | FR-CAT-10 |
| Severity | Major |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

Catalog: the price range slider does not limit the list; products below the minimum and above the maximum stay in the list, also with the default range 1 to 100

## SRS ID

FR-CAT-10

## Severity

Major — a P2 filter has no effect at all: with any range the customer still gets all 26 products, and with the default range 3 products that cost more than $100 are listed.

## Environment

| Item | Value |
| ----- | ----- |
| UI under test (buggy version) | https://with-bugs.practicesoftwaretesting.com |
| Reference UI (normal version) | https://practicesoftwaretesting.com |
| Browser | Chromium (Playwright 1.66, headless, window 1366 × 900 pixels) |
| Date | 2026-12-26 |

## Preconditions

- Guest (not signed in), new browser, no sort, no search, no filter ticked.
- The buggy catalog has 26 products on 3 pages; 3 of them cost more than $100: "Random Orbit Sander" ($100.79), "Cordless Drill 18V" ($119.24), "Cordless Drill 20V" ($125.23).

## Steps to reproduce

1. Open https://with-bugs.practicesoftwaretesting.com/#/ and wait for the 9 product cards.
2. Look at the "Price Range" slider: it shows 1 to 100 on a scale of 0 to 200.
3. Go through all 3 pages ("Next") and note the prices. Go back to page 1.
4. Move the right handle of the slider from 100 to 20 (click the handle and press the Page Down key 8 times, or drag it). The slider now shows "1 - 20".
5. Go through all pages again and note the prices.
6. Reload the page. Move the left handle from 1 to 50 (the slider shows 50 to 100). Go through all pages and note the prices.

## Expected result

FR-CAT-10: "With the range set to min–max, every product shown has min ≤ price ≤ max; both limits are inclusive; the default range is 1 to 100 and the scale is 0 to 200".

- After step 3: no price is above $100.00.
- After step 5: every price is between $1.00 and $20.00.
- After step 6: every price is between $50.00 and $100.00.

## Actual result on the buggy version

- Step 3 (default range 1 to 100): 26 products on 3 pages. 3 of them are above the maximum: "Random Orbit Sander" "$100.79", "Cordless Drill 20V" "$125.23", "Cordless Drill 18V" "$119.24" (all on page 3).
- Step 5 (range 1 to 20): the list does not change. It still has 26 products, from "$4.92" to "$125.23". 12 products are above $20, for example "Bolt Cutters" "$48.41" on page 1, "Circular Saw" "$80.19", "Cordless Drill 20V" "$125.23".
- Step 6 (range 50 to 100): the list does not change. It still has 26 products; 22 of them are outside the range, for example "Phillips Screwdriver" "$4.92" and "Combination Pliers" "$14.15" (below 50) and "Cordless Drill 20V" "$125.23" (above 100).
- The request that the page sends has only the minimum and no maximum: `GET /products?between=price,1&page=0` (step 4) and `GET /products?between=price,50&page=0` (step 6); both return 200 with the full list (`total` 26).
- Reproduced in 2 runs out of 2, each in a new browser.

## Result of the same steps on the normal version

Same steps on https://practicesoftwaretesting.com (2 runs out of 2):

- Step 3 (default range 1 to 100): 45 products on 5 pages, prices from "$3.55" to "$89.55"; none above $100. (The API has 50 products; the 5 outside the range are not listed.)
- Step 5 (range 1 to 20): 26 products, prices from "$3.55" to "$18.63"; none outside 1 to 20. "Bolt Cutters" ($48.41) is no longer on page 1. Request: `QUERY /products` with `"between":"price,1,20"`.
- Step 6 (range 50 to 100): 7 products, prices from "$58.48" to "$89.55"; none outside 50 to 100. Request: `QUERY /products` with `"between":"price,50,100"`.

The normal version meets FR-CAT-10.

## Evidence

`docs/defects/evidence/BUG-07.png` — the buggy home page after step 4: the slider shows "1 - 20" and the third card on page 1 is "Bolt Cutters" with the price "$48.41".

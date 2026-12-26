# BUG-08 — Catalog: the sort options give the reverse order; "Price (Low - High)" lists the most expensive product first and "Price (High - Low)" the cheapest first

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-08 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | FR-CAT-07 |
| Severity | Major |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

Catalog: the sort options give the reverse order; "Price (Low - High)" lists the most expensive product first and "Price (High - Low)" the cheapest first

## SRS ID

FR-CAT-07

## Severity

Major — a P2 function gives the opposite of what the customer chose, for every sort option; the customer who looks for the cheapest product gets the most expensive ones first.

## Environment

| Item | Value |
| ----- | ----- |
| UI under test (buggy version) | https://with-bugs.practicesoftwaretesting.com |
| Reference UI (normal version) | https://practicesoftwaretesting.com |
| Browser | Chromium (Playwright 1.66, headless, window 1366 × 900 pixels) |
| Date | 2026-12-26 |

## Preconditions

- Guest (not signed in), new browser, no search, no filter ticked, price range slider untouched.
- The buggy catalog has 26 products on 3 pages, with prices from $4.92 to $125.23.

## Steps to reproduce

1. Open https://with-bugs.practicesoftwaretesting.com/#/ and wait for the 9 product cards.
2. In the sort list (heading "Sorth") choose "Price (Low - High)".
3. Note the prices of the 9 cards on page 1, then go through pages 2 and 3 ("Next") and note the prices.
4. Reload the page and choose "Price (High - Low)". Note the prices on all 3 pages.

## Expected result

FR-CAT-07: ""Price (Low - High)" orders prices ascending; "Price (High - Low)" descending; equal prices may appear in any order".

- After step 2 the first card is the cheapest product ("Phillips Screwdriver", $4.92) and each next price is equal or higher, over all pages.
- After step 4 the first card is the most expensive product and each next price is equal or lower, over all pages.

## Actual result on the buggy version

- Step 2, "Price (Low - High)": the prices are in descending order. Page 1 shows "Cordless Drill 20V" "$125.23", "Cordless Drill 18V" "$119.24", "Random Orbit Sander" "$100.79", "Circular Saw" "$80.19", "Belt Sander" "$73.59", "Cordless Drill 24V" "$66.54", "Sheet Sander" "$58.48", "Bolt Cutters" "$48.41", "Cordless Drill 12V" "$46.50". Over all 3 pages the 26 prices go down from $125.23 to $4.92.
- Step 4, "Price (High - Low)": the prices are in ascending order. Page 1 starts with "Phillips Screwdriver" "$4.92", "Slip Joint Pliers" "$9.17", "Thor Hammer" "$11.14". Over all 3 pages the 26 prices go up from $4.92 to $125.23.
- The page sends the opposite direction to the API: for "Price (Low - High)" the request is `GET /products?sort=price,desc&between=price,1&page=0`, for "Price (High - Low)" it is `GET /products?sort=price,asc&between=price,1&page=0` (both 200).
- Reproduced in 4 runs out of 4, each in a new browser (2 runs checked page 1, 2 runs checked all 3 pages).

Seen in the same runs, same fault, other requirement (FR-CAT-06): "Name (A - Z)" sends `sort=name,desc` and starts with "Wood Saw", "Thor Hammer", "Slip Joint Pliers"; "Name (Z - A)" sends `sort=name,asc` and starts with "Adjustable Wrench", "Angled Spanner", "Belt Sander".

## Result of the same steps on the normal version

Same steps on https://practicesoftwaretesting.com (4 runs out of 4):

- "Price (Low - High)": page 1 shows "Washers" "$3.55", "Flat-Head Wood Screws" "$3.95", "M4 Nuts" "$4.65", "Phillips Screwdriver" "$4.92", …; over all 5 pages the 45 prices go up from $3.55 to $89.55. Request: `QUERY /products` with `"sort":"price,asc"`.
- "Price (High - Low)": page 1 shows "Drawer Tool Cabinet" "$89.55", "Tool Cabinet" "$86.71", "Circular Saw" "$80.19", …; over all 5 pages the 45 prices go down from $89.55 to $3.55. Request: `QUERY /products` with `"sort":"price,desc"`.
- "Name (A - Z)" starts with "Adjustable Wrench"; "Name (Z - A)" starts with "Wood Saw".

The normal version meets FR-CAT-07.

## Evidence

`docs/defects/evidence/BUG-08.png` — the buggy home page after step 2: the sort list shows "Price (Low - High)" and the first 3 cards are "Cordless Drill 20V" "$125.23", "Cordless Drill 18V" "$119.24" and "Random Orbit Sander" "$100.79".

# BUG-05 — Adding the same product a second time replaces the quantity in the cart: 1 and then 2 gives quantity 2, not 3

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-05 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | FR-CART-02 |
| Severity | Major |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

Adding the same product a second time replaces the quantity in the cart: 1 and then 2 gives quantity 2, not 3

## SRS ID

FR-CART-02

## Severity

Major — the cart holds fewer items than the customer added and no message says so; the customer orders and pays for the wrong quantity.

## Environment

| Item | Value |
| ----- | ----- |
| UI under test (buggy version) | https://with-bugs.practicesoftwaretesting.com |
| Reference UI (normal version) | https://practicesoftwaretesting.com |
| Browser | Chromium (Playwright 1.66, headless, window 1280 × 900 pixels) |
| Date | 2026-12-26 |

## Preconditions

- Guest (not signed in), new browser tab, empty cart.
- The product "Pliers" ($12.01) is in stock.

## Steps to reproduce

1. Open https://with-bugs.practicesoftwaretesting.com/#/product/2 ("Pliers").
2. Leave the quantity at 1 and click "Add to cart". The cart badge shows "1".
3. On the same page type 2 in the quantity field and click "Add to cart".
4. Read the cart badge in the header.
5. Click the cart icon in the header and read the line "Pliers" and the cart total.

## Expected result

FR-CART-02: "Adding quantity 1 and then quantity 2 of one product gives one cart line with quantity 3".

The badge shows "3", the line "Pliers" has quantity 3 and the cart total is "$36.03" (3 × $12.01).

## Actual result on the buggy version

- After step 3 the badge shows "2".
- The cart has 1 line "Pliers" with quantity 2 and the cart total is "$24.02" (2 × $12.01). The first item is lost.
- The other order gives the same fault: quantity 2 and then quantity 1 of "Combination Pliers" left a cart line with quantity 1 and badge "1" (seen in 2 runs).
- Reproduced in 3 runs out of 3 for "1 and then 2" (2 runs with "Combination Pliers": quantity 2, total "$28.30" in place of quantity 3, "$42.45"; 1 run with the data above).

Seen in the same run but not part of this report: after each click on "Add to cart" the message is "Oeps, something went wrong." although the product is added, and the line total shows "$00.00".

## Result of the same steps on the normal version

Same steps on https://practicesoftwaretesting.com with "Pliers": after step 2 the message is "Product added to shopping cart." and the badge shows "1"; after step 3 the badge shows "3"; the cart has 1 line "Pliers" with quantity 3, line total "$36.03" and cart total "$36.03". The normal version meets FR-CART-02.

## Evidence

`docs/defects/evidence/BUG-05.png` — the buggy cart page after adding 1 and then 2 "Pliers": quantity 2, total "$24.02", badge "2".

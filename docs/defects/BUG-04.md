# BUG-04 — Cart: the remove button does not remove the line; no message, and the line, the total and the badge stay the same

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-04 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | FR-CART-06 |
| Severity | Major |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

Cart: the remove button does not remove the line; no message, and the line, the total and the badge stay the same

## SRS ID

FR-CART-06

## Severity

Major — a P1 function does not work at all: a customer cannot take a product out of the cart, so the product stays in the order.

## Environment

| Item | Value |
| ----- | ----- |
| UI under test (buggy version) | https://with-bugs.practicesoftwaretesting.com |
| Reference UI (normal version) | https://practicesoftwaretesting.com |
| Browser | Chromium (Playwright 1.66, headless, window 1280 × 900 pixels) |
| Date | 2026-12-26 |

## Preconditions

- Guest (not signed in), new browser tab, empty cart.
- The products "Pliers" ($12.01) and "Bolt Cutters" ($48.41) are in stock.

## Steps to reproduce

1. Open https://with-bugs.practicesoftwaretesting.com/#/product/2 ("Pliers").
2. Leave the quantity at 1 and click "Add to cart".
3. Open https://with-bugs.practicesoftwaretesting.com/#/product/3 ("Bolt Cutters").
4. Leave the quantity at 1 and click "Add to cart". The cart badge shows "2".
5. Click the cart icon in the header. The cart page (`/#/checkout`) shows 2 lines: "Pliers" and "Bolt Cutters".
6. Click the red remove button (white cross) at the end of the line "Pliers".
7. Click the same button a second time.
8. Reload the page.

## Expected result

FR-CART-06: "Clicking the remove button shows "Product deleted." and the line disappears; the total is recalculated".

After step 6 the message "Product deleted." is shown, only the line "Bolt Cutters" is left, the cart total is "$48.41" and the badge shows "1".

## Actual result on the buggy version

- After step 6: no message is shown. The cart still has 2 lines: "Pliers" (quantity 1) and "Bolt Cutters" (quantity 1). The cart total is still "$60.41" and the badge still shows "2".
- After step 7 (second click): the same, nothing changes.
- After step 8 (reload): the same 2 lines, total "$60.41", badge "2".
- No request is sent to the API when the button is clicked.
- Reproduced in 4 runs out of 4 (2 runs with "Combination Pliers" + "Pliers", where the total stayed "$26.16"; 2 runs with the data above).

Seen in the same screenshot but not part of this report: every line total shows "$00.00", and the cart total "$60.41" is 1 cent lower than $12.01 + $48.41 = $60.42.

## Result of the same steps on the normal version

Same steps on https://practicesoftwaretesting.com (the same 2 products, product pages opened by their URL `/product/<product id>`): after step 6 the message "Product deleted." is shown, the line "Pliers" is gone, the cart shows only "Bolt Cutters" with cart total "$48.41" and badge "1"; the request `DELETE /carts/<cart id>/product/<product id>` returns 204. After a reload the cart still shows only "Bolt Cutters", total "$48.41". The normal version meets FR-CART-06.

## Evidence

`docs/defects/evidence/BUG-04.png` — the buggy cart page after 2 clicks on the remove button of "Pliers": both lines are still there, total "$60.41", badge "2".

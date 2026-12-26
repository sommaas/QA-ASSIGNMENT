# BUG-14 — Product details: the quantity buttons "+" and "−" do nothing; the quantity stays the same after each click

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-14 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | FR-PROD-02 |
| Severity | Minor |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

Product details: the quantity buttons "+" and "−" do nothing; the quantity stays the same after each click

## SRS ID

FR-PROD-02

## Severity

Minor — both quantity buttons of a P2 function have no effect, but the customer can still type the quantity into the field.

## Environment

| Item | Value |
| ----- | ----- |
| UI under test (buggy version) | https://with-bugs.practicesoftwaretesting.com |
| Reference UI (normal version) | https://practicesoftwaretesting.com |
| Browser | Chromium (Playwright 1.66, headless, window 1366 × 900 pixels) |
| Date | 2026-12-26 |

## Preconditions

- Guest (not signed in), new browser.
- The product "Thor Hammer" ($11.14) is in stock (the "Add to cart" button and both quantity buttons are enabled).

## Steps to reproduce

1. Open https://with-bugs.practicesoftwaretesting.com/#/product/9 ("Thor Hammer"). The quantity field shows 1.
2. Click the "+" button (right of the quantity field) 3 times. Read the quantity after each click.
3. Type 5 into the quantity field and leave the field.
4. Click the "+" button once. Read the quantity.
5. Click the "−" button (left of the quantity field) 2 times. Read the quantity after each click.

## Expected result

FR-PROD-02: "The quantity starts at 1; "Increase quantity" adds 1; "Decrease quantity" subtracts 1; at 1 "Decrease quantity" leaves 1 and at 99 "Increase quantity" leaves 99; typing 100 shows 99; typing 0, −1 or 1.5 shows 1".

- After step 2 the quantity is 2, then 3, then 4.
- After step 4 the quantity is 6.
- After step 5 the quantity is 5, then 4.

## Actual result on the buggy version

- Step 2: the quantity stays 1 after each of the 3 clicks on "+".
- Step 3: the field shows 5 (typing works).
- Step 4: the quantity stays 5 after the click on "+".
- Step 5: the quantity stays 5 after each of the 2 clicks on "−".
- Both buttons are enabled and can be clicked; no message is shown.
- Reproduced in 2 runs out of 2 with these steps, each in a new browser. In 2 earlier runs with other click orders the result was the same. The "+" and "−" buttons also had no effect on "Combination Pliers" (`/#/product/1`) and "Cordless Drill 24V" (`/#/product/24`): after 2 clicks on "+" the quantity was still 1.

## Result of the same steps on the normal version

Same steps on https://practicesoftwaretesting.com (product "Thor Hammer", opened by its URL `/product/<product id>`; 2 runs out of 2): the quantity starts at 1; after the 3 clicks on "Increase quantity" it is 2, 3, 4; after typing 5 it is 5; after 1 click on "Increase quantity" it is 6; after the 2 clicks on "Decrease quantity" it is 5, then 4. The normal version meets FR-PROD-02.

## Evidence

`docs/defects/evidence/BUG-14.png` — the buggy details page of "Thor Hammer" after 3 clicks on "+": the quantity field still shows 1.

# Acceptance scenarios: cart (CART)
# Version 1.0, 2026-12-26. Source: docs/01-srs.md v1.4, section 3.4.
# Totals are stated for a cart with no discount; discount rules are open (SRS Q41).

Feature: Cart
  A user collects products in a cart and sees what they cost.

  @FR-CART-01 @P1 @ui
  Scenario: A user adds a product to the cart
    Given a guest with no cart on the details page of a product that is in stock
    When the guest clicks "Add to cart"
    Then the message "Product added to shopping cart." is shown within 3 seconds
    And the cart badge shows "1"

  @FR-CART-01 @P1 @ui
  Scenario: The badge shows the sum of the quantities of all lines
    Given a cart with 99 items of one product and 1 item of another product
    When the user opens the home page
    Then the cart badge shows "100"

  @FR-CART-02 @P2 @api
  Scenario: Adding the same product again increases its quantity
    Given a cart that holds 1 item of a product
    When 2 more items of the same product are added with "POST /carts/{id}"
    Then the cart has 1 line for that product
    And the line's quantity is 3

  @FR-CART-03 @P1 @NFR-13 @ui
  Scenario: The cart shows each line and the totals
    Given a cart with 2 items of product A and 1 item of product B, with prices read through the API
    When the user opens the cart page
    Then each line shows the product name, the quantity, the unit price and a line total equal to quantity × unit price
    And the cart total equals the sum of the line totals
    And every amount has exactly 2 decimals

  @FR-CART-04 @P1 @ui
  Scenario: A user changes a quantity in the cart
    Given a cart with 1 item of a product, shown on the cart page
    When the user changes the quantity to 3 and leaves the field
    Then the message "Product quantity updated." is shown within 3 seconds
    And the line total is 3 × the unit price
    And the cart total equals the line total

  # Boundary value analysis on the cart quantity field: limits 1 and 99
  @FR-CART-05 @P2 @ui @boundary @negative
  Scenario: A quantity above 99 is set back to 99
    Given a cart with 1 item of a product, shown on the cart page
    When the user types 100 as the quantity and leaves the field
    Then the quantity field shows 99
    And the message "You can order at most 99 of this product." is shown

  @FR-CART-05 @P2 @ui @boundary @negative
  Scenario Outline: A quantity below 1 is set to 1
    Given a cart with 2 items of a product, shown on the cart page
    When the user types <typed> as the quantity and leaves the field
    Then the quantity field shows 1
    And the stored quantity of the line is 1

    Examples:
      | typed |
      | 0     |
      | -1    |

  @FR-CART-06 @P1 @ui
  Scenario: A user removes a line from the cart
    Given a cart with product A and product B, shown on the cart page
    When the user clicks the remove button of product A
    Then the message "Product deleted." is shown within 3 seconds
    And the line of product A is gone
    And the cart total equals the line total of product B

  @FR-CART-07 @P2 @ui
  Scenario: The cart survives a page reload
    Given a guest with 1 product in the cart
    When the guest reloads the page
    Then the cart badge still shows "1"
    And the cart page still shows that product

  @FR-CART-07 @P2 @ui
  Scenario: The cart survives a login
    Given a guest with 1 product in the cart
    When the guest logs in as a registered customer
    Then the cart badge still shows "1"

  @FR-CART-08 @P3 @ui @manual
  Scenario: An empty cart offers no way to check out
    Given a user with no items in the cart
    When the user opens "/checkout"
    Then only the 4 step circles are shown
    And no line, no total and no "Proceed to checkout" button is shown

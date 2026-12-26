# Acceptance scenarios: checkout (CHK)
# Version 1.0, 2026-12-26. Source: docs/01-srs.md v1.4, section 3.5.
# Steps: 1 cart, 2 sign in, 3 billing address, 4 payment.
# A tag @Dnn means the normal version is known to differ (SRS 7.1, possible defect Dnn).

Feature: Checkout
  A customer turns a cart into an order.

  @FR-CHK-01 @P1 @ui
  Scenario: A guest sees the login form at step 2
    Given a guest with 1 product in the cart at checkout step 1
    When the guest clicks "Proceed to checkout"
    Then step 2 shows the login form

  @FR-CHK-01 @P1 @ui
  Scenario: A guest who logs in at step 2 stays in the checkout
    Given a guest with 1 product in the cart at checkout step 2
    When the guest logs in as a registered customer
    Then the URL is still "/checkout"
    And the cart ID and the cart badge are unchanged
    And "Proceed to checkout" is enabled

  @FR-CHK-02 @P1 @ui
  Scenario: A signed-in customer passes step 2 without logging in again
    Given a signed-in customer with 1 product in the cart at checkout step 1
    When the customer clicks "Proceed to checkout"
    Then step 2 shows "Hello <first name> <last name>, you are already logged in. You can proceed to checkout."
    And "Proceed to checkout" is enabled

  # Equivalence partitioning: one empty field per row
  @FR-CHK-03 @P1 @ui @negative
  Scenario Outline: The billing address is required
    Given a signed-in customer at checkout step 3 with all address fields filled
    When the customer clears the field "<field>"
    Then "Proceed to checkout" is disabled

    Examples:
      | field        |
      | Postal code  |
      | House number |
      | Street       |
      | City         |
      | State        |

  @FR-CHK-03 @P1 @ui
  Scenario: A complete billing address enables the next step
    Given a signed-in customer at checkout step 3 with one address field empty
    When the customer fills that field
    Then "Proceed to checkout" is enabled

  @FR-CHK-04 @P2 @ui
  Scenario: The billing address starts from the profile
    Given a signed-in customer whose profile has a country, postal code, street, city and state
    When the customer reaches checkout step 3
    Then the form shows those 5 values
    And the house number is empty

  @FR-CHK-04 @P2 @ui
  Scenario: The postcode lookup completes the address
    Given a signed-in customer at checkout step 3 with country and postal code filled
    When the customer fills the house number
    Then the form calls "GET /postcode-lookup"
    And street, city and state show the values of that answer

  @FR-CHK-05 @P1 @ui
  Scenario: The customer can choose one of 5 payment methods
    Given a signed-in customer with a complete billing address
    When the customer reaches checkout step 4
    Then the payment method list offers exactly Bank Transfer, Cash on Delivery, Credit Card, Buy Now Pay Later, Gift Card
    And "Check payment" is disabled

  # Decision table: payment method -> fields shown
  @FR-CHK-06 @P2 @ui
  Scenario Outline: Each payment method asks for its own details
    Given a signed-in customer at checkout step 4
    When the customer chooses "<method>"
    Then the form shows <fields>

    Examples:
      | method            | fields                                                              |
      | Bank Transfer     | Bank Name, Account Name, Account Number                             |
      | Credit Card       | Credit Card Number, Expiration Date, CVV, Card Holder Name          |
      | Buy Now Pay Later | Monthly Installments with the choices 3, 6, 9, 12                   |
      | Gift Card         | Gift Card Number (at most 16 characters), Validation Code (at most 4 characters) |
      | Cash on Delivery  | no further field                                                    |

  @FR-CHK-06 @P2 @ui @negative @D39
  Scenario: The payment cannot be checked while the card fields are empty
    Given a signed-in customer at checkout step 4
    When the customer chooses "Credit Card" and leaves all 4 fields empty
    Then "Check payment" is disabled

  # Equivalence partitioning: one invalid card field per row
  @FR-CHK-07 @P2 @ui @negative
  Scenario Outline: Credit card details are validated
    Given a signed-in customer at checkout step 4 with "Credit Card" chosen and valid details
    When the customer changes <field> to <value>
    Then the message "<message>" is shown
    And "Check payment" is disabled

    Examples:
      | field            | value                               | message                                |
      | the card number  | a number not in the form dddd-dddd-dddd-dddd | Invalid card number format.   |
      | the expiry date  | a text not in the form MM/YYYY      | Invalid date format. Use MM/YYYY.      |
      | the expiry date  | a month before the current month    | Expiration date must be in the future. |
      | the CVV          | 2 digits                            | CVV must be 3 or 4 digits.             |

  @FR-CHK-08 @P1 @ui
  Scenario: A valid payment is confirmed
    Given a signed-in customer at checkout step 4 with "Cash on Delivery" chosen
    When the customer clicks "Check payment"
    Then the message "Payment was successful" is shown
    And the button text is "Confirm"

  @FR-CHK-08 @P1 @ui @negative @D39
  Scenario: Another payment method needs a new check
    Given a signed-in customer at checkout step 4 after a successful check with "Cash on Delivery"
    When the customer chooses "Credit Card"
    Then the button text is "Check payment" again

  @FR-CHK-09 @P1 @ui
  Scenario: Confirming places the order
    Given a signed-in customer at checkout step 4 after a successful payment check
    When the customer clicks "Confirm"
    Then the message "Thanks for your order! Your invoice number is INV-<4-digit year><6 digits>." is shown within 3 seconds
    And "POST /invoices" returns 201

  @FR-CHK-09 @P1 @ui @negative @D37
  Scenario: Clicking "Confirm" twice creates 1 order
    Given a signed-in customer at checkout step 4 after a successful payment check
    When the customer clicks "Confirm" 2 times in a row without waiting for the answer
    Then exactly 1 new invoice exists for the customer

  @FR-CHK-10 @P1 @ui
  Scenario: A placed order appears in the customer's invoices with the cart total
    Given a signed-in customer who placed an order and noted the cart total of step 1 and the invoice number
    When the customer opens "/account/invoices"
    Then the invoice number is listed
    And its total equals the noted cart total

  @FR-CHK-11 @P2 @ui
  Scenario: The cart is empty after an order
    Given a signed-in customer who has just seen the order confirmation message
    When the customer opens "/checkout"
    Then no cart line is shown
    And the cart badge is gone
    And the session storage has no "cart_id"

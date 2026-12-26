# Acceptance scenarios: my account (ACC)
# Version 1.0, 2026-12-26. Source: docs/01-srs.md v1.4, section 3.6.
# Password changes are made on a throwaway customer only, never on the project account.
# A tag @Dnn means the normal version is known to differ (SRS 7.1, possible defect Dnn).

Feature: My account
  A customer manages their profile, password, favourites and invoices.

  @FR-ACC-01 @P2 @ui
  Scenario: A customer sees an account overview
    Given a signed-in customer
    When the customer opens "/account"
    Then the heading is "My account"
    And links to Favorites, Profile, Invoices and Messages are shown

  @FR-ACC-01 @P2 @ui
  Scenario Outline: Each overview link opens its page
    Given a signed-in customer on "/account"
    When the customer clicks "<link>"
    Then the URL is "<url>"

    Examples:
      | link      | url                |
      | Favorites | /account/favorites |
      | Profile   | /account/profile   |
      | Invoices  | /account/invoices  |
      | Messages  | /account/messages  |

  @FR-ACC-02 @P2 @ui
  Scenario: A customer views their profile
    Given a signed-in customer and the answer of "GET /users/me" for that customer
    When the customer opens "/account/profile"
    Then the form shows the first name, last name, email, phone, street, postal code, city, state and country of that answer

  @FR-ACC-03 @P2 @ui
  Scenario: A customer updates their profile
    Given a signed-in throwaway customer on "/account/profile" with a new phone number typed
    When the customer clicks "Update Profile"
    Then the message "Your profile is successfully updated!" is shown within 3 seconds
    And after a reload the new phone number is shown

  # Boundary value analysis on the field lengths of the profile
  @FR-ACC-03 @P2 @api @boundary
  Scenario Outline: The profile limits the length of its fields
    Given a signed-in throwaway customer
    When the customer's record is updated with a <field> of <length> characters
    Then the answer has status <status>

    Examples:
      | field      | length | status |
      | first name | 40     | 200    |
      | first name | 41     | 422    |
      | last name  | 20     | 200    |
      | last name  | 21     | 422    |
      | phone      | 24     | 200    |
      | phone      | 25     | 422    |

  @FR-ACC-03 @P2 @api @negative
  Scenario: The profile needs a first name
    Given a signed-in throwaway customer
    When the customer's record is updated with an empty first name
    Then the answer has status 422
    And the answer contains "The first name field is required."

  @FR-ACC-03 @P2 @api @negative @D25
  Scenario: The profile rejects an email that another account uses
    Given two throwaway customers A and B
    When customer A's record is updated with customer B's email
    Then the answer has status 409
    And customer A's email is unchanged
    And the answer contains no database error text

  @FR-ACC-04 @P1 @ui @negative
  Scenario: Changing the password needs the right current password
    Given a signed-in throwaway customer on "/account/profile" with a wrong current password and a valid new password typed twice
    When the customer clicks "Change Password"
    Then the message "Your current password does not matches with the password." is shown
    And a login with the old password still returns 200

  @FR-ACC-04 @P1 @ui @negative @D14
  Scenario: The empty change-password form names the required fields
    Given a signed-in throwaway customer on "/account/profile" with all 3 password fields empty
    When the customer clicks "Change Password"
    Then a required-field message is shown
    And the message "Your current password does not matches with the password." is not shown

  @FR-ACC-05 @P2 @api
  Scenario: A customer changes their password
    Given a signed-in throwaway customer
    When "POST /users/change-password" is sent with the right current password and a valid new password entered twice
    Then the answer is 200 {"success":true}
    And a login with the old password returns 401
    And a login with the new password returns 200

  @FR-ACC-05 @P2 @api @negative
  Scenario Outline: A password change is refused
    Given a signed-in throwaway customer
    When "POST /users/change-password" is sent with the right current password and <new password>
    Then the answer has status 422
    And a login with the old password still returns 200

    Examples:
      | new password                                              |
      | a valid new password and a confirmation that differs      |
      | a new password of 7 characters entered twice              |

  @FR-ACC-06 @P2 @ui
  Scenario: A customer sees their favourites
    Given a signed-in customer with 1 favourite made through the API
    When the customer opens "/account/favorites"
    Then the favourite is listed with the product's name and description

  @FR-ACC-06 @P2 @ui
  Scenario: A customer removes a favourite
    Given a signed-in customer with 1 favourite, shown on "/account/favorites"
    When the customer clicks the delete button of that favourite
    Then the favourite is no longer listed
    And "DELETE /favorites/{id}" returns 204

  @FR-ACC-07 @P1 @ui
  Scenario: A customer sees a list of their invoices
    Given a signed-in customer with 1 order placed through the API
    When the customer opens "/account/invoices"
    Then a row shows that order's Invoice Number, Billing Address, Invoice Date and Total
    And the row has a "Details" link

  @FR-ACC-08 @P2 @ui
  Scenario: A customer opens an invoice
    Given a signed-in customer with 1 order placed through the API, listed on "/account/invoices"
    When the customer clicks "Details" for that order
    Then the page shows the invoice number, date, total, billing address and payment method of the order
    And one line per product with quantity, price and line total

  @FR-ACC-09 @P3 @ui @manual
  Scenario: A customer downloads an invoice as PDF
    Given a signed-in customer with an invoice whose PDF status is "COMPLETED"
    When the customer clicks "Download PDF" on the invoice details page
    Then a file of type "application/pdf" is downloaded

  @FR-ACC-10 @P3 @ui @manual
  Scenario: A customer sees the messages they sent
    Given a signed-in customer who sent 1 contact message
    When the customer opens "/account/messages"
    Then the message is listed with the columns Subject, Message, Status, Date
    And the row has a "Details" link

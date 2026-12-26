# Acceptance scenarios: administration (ADM)
# Version 1.0, 2026-12-26. Source: docs/01-srs.md v1.4, section 3.8.
# Admin scenarios act only on records the test created (a brand with a unique slug, the
# project's own order). Parts of FR-ADM-04, -07, -09 and -10 are still marked [verify] in the
# SRS; those parts have no scenario here and are listed in the report of task B2.
# A tag @Dnn means the normal version is known to differ (SRS 7.1, possible defect Dnn).

Feature: Administration
  An admin manages the shop, and nobody else can reach the admin pages.

  @FR-ADM-01 @P1 @ui @negative
  Scenario Outline: A guest cannot open an admin page
    Given a guest
    When the guest opens "<page>"
    Then the browser ends on "/auth/login"

    Examples:
      | page             |
      | /admin/dashboard |
      | /admin/users     |
      | /admin/orders    |
      | /admin/brands    |

  @FR-ADM-01 @P1 @ui @negative
  Scenario Outline: A customer cannot open an admin page
    Given a signed-in customer
    When the customer opens "<page>"
    Then the browser ends on "/auth/login"
    And the customer's token still gets 200 on "GET /users/me"

    Examples:
      | page             |
      | /admin/dashboard |
      | /admin/users     |
      | /admin/orders    |

  @FR-ADM-01 @P1 @ui
  Scenario: An admin opens the admin dashboard
    Given a signed-in admin
    When the admin opens "/admin/dashboard"
    Then the URL is "/admin/dashboard"

  @FR-ADM-02 @P2 @ui
  Scenario: The dashboard shows the latest orders
    Given a signed-in admin
    When the admin opens "/admin/dashboard"
    Then a table with the columns Invoice Number, Billing Address, Invoice Date, Status and Total is shown
    And every row has the status "AWAITING_FULFILLMENT"

  @FR-ADM-03 @P2 @ui @negative
  Scenario: The brand form rejects empty fields
    Given a signed-in admin on the "Add Brand" form with both fields empty
    When the admin saves the form
    Then the messages "Name is required" and "Slug is required" are shown

  @FR-ADM-03 @P2 @ui
  Scenario: An admin adds a brand
    Given a signed-in admin on the "Add Brand" form with a unique name and a unique slug typed
    When the admin saves the form
    Then the message "Brand saved!" is shown
    And the brand list shows the new brand with its Id, Name and Slug

  @FR-ADM-03 @P2 @api @negative
  Scenario: A brand slug is unique
    Given a brand created by the test
    When an admin creates a second brand with the same slug
    Then the answer has status 409
    And the answer contains "A brand already exists with this slug."

  @FR-ADM-03 @P2 @ui
  Scenario: An admin renames a brand
    Given a signed-in admin on the edit form of a brand created by the test, with a new name typed
    When the admin saves the form
    Then the message "Brand saved!" is shown
    And the brand list shows the new name

  @FR-ADM-03 @P2 @ui
  Scenario: An admin deletes a brand without products
    Given a signed-in admin on the brand list that shows a brand created by the test
    When the admin deletes that brand
    Then the message "Brand deleted." is shown
    And the brand's row is gone

  @FR-ADM-04 @P2 @ui
  Scenario: An admin sees the product list
    Given a signed-in admin
    When the admin opens the admin product list
    Then the list shows the columns Id, Name, Stock, Price
    And the first page has 9 rows

  @FR-ADM-05 @P2 @ui
  Scenario: An admin changes an order's status
    Given a signed-in admin on the details page of an order placed by the project account
    When the admin chooses "SHIPPED" and clicks "Update status"
    Then the message "Status updated!" is shown
    And after a reload the status shown is "SHIPPED"

  @FR-ADM-05 @P2 @ui
  Scenario: The order details offer 5 status values
    Given a signed-in admin
    When the admin opens the details page of an order placed by the project account
    Then the status list offers exactly AWAITING_FULFILLMENT, ON_HOLD, AWAITING_SHIPMENT, SHIPPED, COMPLETED

  @FR-ADM-05 @P2 @ui @negative @D13
  Scenario: The date field of the order details is not labelled as the invoice number
    Given a signed-in admin
    When the admin opens the details page of an order placed by the project account
    Then the field that shows the invoice date is not labelled "Invoice Number"

  @FR-ADM-06 @P2 @ui
  Scenario: An admin lists users
    Given a signed-in admin
    When the admin opens "/admin/users"
    Then the list shows the columns Id, Name, Email
    And a page has at most 15 rows

  @FR-ADM-06 @P2 @ui
  Scenario: An admin searches users by name
    Given a signed-in admin on "/admin/users" and a throwaway customer with a unique first name
    When the admin searches for that first name
    Then every row shown has that name
    And the throwaway customer is among the rows

  @FR-ADM-07 @P3 @ui @manual
  Scenario: An admin reads contact messages
    Given a signed-in admin
    When the admin opens "/admin/messages"
    Then the list shows the columns Name, Subject, Status, Date

  @FR-ADM-08 @P3 @ui @manual
  Scenario: An admin views sales reports
    Given a signed-in admin
    When the admin opens Reports, then Statistics
    Then tables for best-selling categories, most purchased products and customers by country are shown

  @FR-ADM-09 @P3 @ui @manual
  Scenario: An admin sees the category list
    Given a signed-in admin
    When the admin opens the admin category list
    Then the list shows the columns Id, Parent_id, Name, Slug

  @FR-ADM-10 @P2 @ui
  Scenario: The Add User form has its fields
    Given a signed-in admin on "/admin/users"
    When the admin opens "Add User"
    Then the form shows First Name, Last Name, Date of birth, Street, Postal code, City, State, Country, Phone, Email, Enabled, Failed login attempts, Password

  @FR-ADM-10 @NFR-04 @P2 @ui @negative @D16
  Scenario: The Add User form masks the password
    Given a signed-in admin on the "Add User" form
    When the admin types a password
    Then the password field has the type "password"

  @FR-ADM-10 @P2 @api
  Scenario: An admin deletes a user
    Given a throwaway customer with no order and no message reply
    When an admin sends "DELETE /users/{id}" for that customer
    Then the answer has status 204
    And a login with that customer's credentials returns 401

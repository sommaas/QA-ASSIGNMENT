# Acceptance scenarios: non-functional requirements (NFR-01 to NFR-15)
# Version 1.0, 2026-12-26. Source: docs/01-srs.md v1.4, section 5.
# The NFRs have no priority in the SRS, so these scenarios carry no @P tag.
# NFR-05 (session), NFR-06 (access control) and NFR-07 (privacy at forgot password) are
# covered by tagged scenarios in api.feature and auth.feature.
# A tag @Dnn means the normal version is known to differ (SRS 7.1, possible defect Dnn).

Feature: Non-functional requirements
  The shop meets its limits for time, security, accessibility, compatibility and data integrity.

  @NFR-01 @api @timing
  Scenario: Catalog reads answer within the time limit
    Given the public API
    When "GET /products" is sent 30 times, one request after another
    Then the 95th percentile of the response times is at most 2 000 ms

  @NFR-02 @ui @timing
  Scenario: The home page becomes usable within the time limit
    Given Chromium at 1366 × 900 pixels
    When the home page is loaded 10 times
    Then in at least 9 of the 10 loads the first product card is visible at most 5 seconds after navigation starts

  @NFR-03 @api
  Scenario: The API redirects plain HTTP to HTTPS
    Given the API address with the scheme "http://"
    When a GET request is sent without following redirects
    Then the answer has status 301 or 308
    And its "Location" starts with "https://"

  @NFR-03 @api @negative @D47
  Scenario: The UI redirects plain HTTP to HTTPS
    Given the UI address with the scheme "http://"
    When a GET request is sent without following redirects
    Then the answer has status 301 or 308
    And its "Location" starts with "https://"

  @NFR-03 @ui
  Scenario: Every request of the journey uses HTTPS
    Given a customer and a product in stock
    When the customer completes the journey from the home page to the invoice list
    Then 0 requests made by the page start with "http://"

  @NFR-04 @api
  Scenario Outline: An answer never contains a password
    Given a throwaway customer
    When "<request>" is sent for that customer
    Then the answer has no "password" key at any depth

    Examples:
      | request              |
      | POST /users/register |
      | POST /users/login    |
      | GET /users/me        |
      | GET /users/{id}      |

  @NFR-04 @ui
  Scenario Outline: A password input hides what is typed
    Given a user on the <page> page
    When the page has loaded
    Then every password input has the type "password"

    Examples:
      | page     |
      | Login    |
      | Register |
      | Profile  |

  @NFR-05 @api
  Scenario: A token that was logged out stops working at once
    Given a customer token that was used for "GET /users/logout"
    When "GET /users/me" is sent with it
    Then the answer has status 401

  @NFR-07 @api
  Scenario: Login does not tell whether an email is registered
    Given a throwaway customer and an email that is not registered
    When a login is sent with a wrong password for each of the two emails
    Then both answers have the same status and the same body

  @NFR-08 @ui @a11y @D53
  Scenario Outline: A key page has no critical or serious accessibility violation
    Given a user on the <page> page
    When axe-core checks the page against WCAG 2.1 A and AA
    Then 0 violations of impact "critical" or "serious" are reported

    Examples:
      | page            |
      | Home            |
      | Login           |
      | Register        |
      | Product details |
      | Cart            |

  @NFR-09 @ui @a11y
  Scenario Outline: Every form field has a label
    Given a user on the <page> page
    When axe-core runs the rule "label" on the page
    Then the rule reports 0 violations

    Examples:
      | page                             |
      | Login                            |
      | Register                         |
      | Contact                          |
      | Checkout step 3, billing address |
      | Checkout step 4, payment         |

  @NFR-10 @ui
  Scenario Outline: The P1 UI scenarios pass in three browser engines
    Given the UI tests tagged "@P1"
    When they run on <engine> at 1366 × 900 pixels
    Then each has the same result as on Chromium

    Examples:
      | engine  |
      | Firefox |
      | WebKit  |

  @NFR-11 @ui @manual
  Scenario: The UI is offered in 7 languages
    Given a guest on the home page
    When the guest opens the language menu
    Then it lists DE, EL, EN, ES, FR, NL, TR

  @NFR-11 @ui @manual
  Scenario: Choosing German changes the header without a reload
    Given a guest on the home page
    When the guest chooses "DE" in the language menu
    Then the header shows "Kontakt" and "Einloggen"

  @NFR-12 @ui @D24
  Scenario: The main journey causes no server errors
    Given a customer and a product in stock
    When the customer completes the journey from the home page to the invoice list within 300 seconds
    Then 0 responses have a status of 500 or above

  @NFR-13 @api
  Scenario: An invoice total equals the sum of its lines
    Given a cart with 2 items of product A and 1 item of product B and no discount
    When the owner places an order for that cart
    Then the invoice "total" equals 2 × price A + 1 × price B with a difference of 0.00

  @NFR-14 @ui
  Scenario Outline: An action that changes data gives feedback within 3 seconds
    Given a user who is ready to <action>
    When the user performs the action
    Then the message "<message>" is shown within 3 seconds

    Examples:
      | action            | message                                |
      | add to cart       | Product added to shopping cart.        |
      | update a quantity | Product quantity updated.              |
      | remove a line     | Product deleted.                       |
      | update the profile | Your profile is successfully updated! |
      | place an order    | Thanks for your order!                 |

  @NFR-15 @ui @manual
  Scenario: An unknown address ends on the home page
    Given a guest
    When the guest opens "/this-page-does-not-exist"
    Then the browser ends on "/"
    And the product list is shown

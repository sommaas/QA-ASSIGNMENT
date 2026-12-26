# Acceptance scenarios: registration and login (AUTH)
# Version 1.0, 2026-12-26. Source: docs/01-srs.md v1.4, section 3.1.
# Each scenario states what the SRS requires. A tag @Dnn means the normal version is known
# to differ (SRS 7.1, possible defect Dnn). "A valid password" meets FR-AUTH-03; no real
# password is written in this file.

Feature: Registration and login
  A guest can create a customer account and sign in, and nobody else can use that account.

  @FR-AUTH-01 @P1 @ui
  Scenario: A guest registers with valid data
    Given a guest on the Register page with all 12 fields valid and an email that is not registered
    When the guest clicks "Register"
    Then "POST /users/register" returns 201
    And the browser shows "/auth/login" with an empty login form
    And the header still shows "Sign in"
    And a login with the new email and password returns 200

  @FR-AUTH-02 @P1 @ui @negative
  Scenario: The registration form rejects empty required fields
    Given a guest on the Register page with all fields empty
    When the guest clicks "Register"
    Then no "POST /users/register" request is sent
    And these 12 messages are shown:
      | First name is required    |
      | Last name is required     |
      | Date of Birth is required |
      | Country is required       |
      | Postcode is required      |
      | House number is required  |
      | Street is required        |
      | City is required          |
      | State is required         |
      | Phone is required.        |
      | Email is required         |
      | Password is required      |

  # Boundary value analysis (length 7 and 8) and equivalence partitioning (one missing character kind per row)
  @FR-AUTH-03 @P1 @api @boundary @negative
  Scenario Outline: Registration enforces the password policy
    Given a registration body that is valid except for its password
    When the body is sent to "POST /users/register" with <password>
    Then the answer has status <status>
    And the answer contains <message>

    Examples:
      | password                                                       | status | message                                                                            |
      | a password of 7 characters with all 4 kinds of character       | 422    | "The password field must be at least 8 characters."                                |
      | a password of 8 characters with all 4 kinds of character       | 201    | the new user's "id"                                                                |
      | a password of 10 characters with no symbol                     | 422    | "The password field must contain at least one symbol."                             |
      | a password of 10 characters with no uppercase letter           | 422    | "The password field must contain at least one uppercase and one lowercase letter." |
      | a password of 10 characters with no lowercase letter           | 422    | "The password field must contain at least one uppercase and one lowercase letter." |
      | a password of 10 characters with no digit                      | 422    | "The password field must contain at least one number."                             |

  @FR-AUTH-03 @P1 @ui @negative @D1
  Scenario: The registration form names the 8-character rule
    Given a guest on the Register page
    When the guest types a password of 7 characters and leaves the field
    Then the password message names 8 characters as the minimum

  @FR-AUTH-04 @P2 @api @negative
  Scenario: Registration rejects a password known from a data leak
    Given a registration body that is valid except that its password is the leaked password named in SRS FR-AUTH-04
    When the body is sent to "POST /users/register"
    Then the answer has status 422
    And the answer contains "The given password has appeared in a data leak. Please choose a different password."

  # Boundary value analysis on the age in days
  @FR-AUTH-05 @P2 @api @boundary
  Scenario Outline: Registration enforces the age limits
    Given a registration body that is valid except for its date of birth
    When the body is sent to "POST /users/register" with a date of birth <age> before today
    Then the answer has status <status>
    And the answer contains <message>

    Examples:
      | age                  | status | message                                      |
      | 18 years minus 1 day | 422    | "Customer must be 18 years old."             |
      | 18 years plus 1 day  | 201    | the new user's "id"                          |
      | exactly 75 years     | 201    | the new user's "id"                          |

    @D22
    Examples: exactly at the lower limit
      | age              | status | message             |
      | exactly 18 years | 201    | the new user's "id" |

    @D21
    Examples: just above the upper limit
      | age                 | status | message                                      |
      | 75 years plus 1 day | 422    | "Customer must be younger than 75 years old." |

  @FR-AUTH-05 @P2 @api @negative @D23
  Scenario: Registration rejects a body with no date of birth
    Given a registration body that is valid except that it has no "dob"
    When the body is sent to "POST /users/register"
    Then the answer has status 422
    And no account is created for that email

  @FR-AUTH-05 @P2 @ui @negative
  Scenario: The registration form shows the age message of the API
    Given a guest on the Register page with all fields valid except a date of birth 17 years before today
    When the guest clicks "Register"
    Then the form shows "Customer must be 18 years old."

  @FR-AUTH-06 @P1 @api @negative
  Scenario: Registration rejects an email that is already registered
    Given a registered customer
    When a valid registration body with that customer's email is sent to "POST /users/register"
    Then the answer has status 409
    And the answer contains "A customer with this email address already exists."
    And a login with the first customer's password still returns 200

  @FR-AUTH-07 @P2 @ui @negative
  Scenario: The registration form rejects a malformed email
    Given a guest on the Register page
    When the guest types "not-an-email" as the email and leaves the field
    Then the form shows "Email format is invalid"
    And no "POST /users/register" request is sent

  # Equivalence partitioning: 4 classes of malformed email
  @FR-AUTH-07 @P2 @api @negative @D2
  Scenario Outline: The API rejects a malformed email
    Given a registration body that is valid except for its email
    When the body is sent to "POST /users/register" with an email <form>
    Then the answer has status 422
    And the answer names the key "email"
    And no account is created for that email

    Examples:
      | form           |
      | with no "@"    |
      | with "@@"      |
      | with a space   |
      | with no domain |

  @FR-AUTH-08 @P1 @ui @smoke
  Scenario: A customer logs in with email and password
    Given a registered customer on the Login page with their email and password typed
    When the customer submits the login form
    Then the URL is "/account"
    And the heading is "My account"
    And the user menu shows the customer's first and last name

  # Equivalence partitioning: the two ways credentials can be wrong
  @FR-AUTH-09 @P1 @ui @negative
  Scenario Outline: Login rejects wrong credentials
    Given a guest on the Login page with <credentials> typed
    When the guest submits the login form
    Then the message "Invalid email or password" is shown
    And the URL is still "/auth/login"
    And no user menu is shown

    Examples:
      | credentials                                         |
      | an email that is not registered and a valid password |
      | a registered email and a wrong password              |

  @FR-AUTH-10 @P2 @ui @negative
  Scenario Outline: The login form validates its fields before sending
    Given a guest on the Login page with <input> typed
    When the guest submits the login form
    Then the form shows <messages>
    And no "POST /users/login" request is sent

    Examples:
      | input                                           | messages                                       |
      | nothing                                         | "Email is required" and "Password is required" |
      | the email "not-an-email" and a valid password   | "Email format is invalid"                      |
      | a registered email and a password of 1 character | "Password length is invalid"                   |

  # State transition: failed-login counter 0 -> 1 -> 2 -> 3 (locked)
  @FR-AUTH-11 @P2 @api @negative
  Scenario: An account is locked after 3 failed logins
    Given a throwaway customer with 3 failed logins in a row
    When the customer logs in with the correct password
    Then the answer has status 423
    And the answer is {"error":"Account locked, too many failed attempts. Please contact the administrator."}

  @FR-AUTH-11 @P2 @api
  Scenario: A successful login resets the failed-login counter
    Given a throwaway customer with 2 failed logins in a row
    When the customer logs in with the correct password
    Then the answer has status 200
    And the customer's "failed_login_attempts" is 0

  @FR-AUTH-11 @P2 @api
  Scenario: An admin unlocks a locked account
    Given a throwaway customer who is locked after 3 failed logins
    When an admin sets the customer's "failed_login_attempts" to 0
    Then a login with the correct password returns 200

  @FR-AUTH-12 @P1 @ui @D52
  Scenario: A signed-in user signs out
    Given a signed-in customer on the home page
    When the customer chooses "Sign out" in the user menu
    Then the header shows "Sign in"
    And opening "/account" ends on "/auth/login"
    And "GET /users/me" with the previous token returns 401

  @FR-AUTH-13 @P1 @ui @negative
  Scenario: The forgot-password form needs an email
    Given a guest on the Forgot password page with an empty email field
    When the guest submits the form
    Then the form shows "Email is required"
    And no "POST /users/forgot-password" request is sent

  @FR-AUTH-13 @NFR-07 @P1 @api @D5
  Scenario: A reset request answers the same for a registered and an unknown email
    Given a throwaway customer and an email that is not registered
    When "POST /users/forgot-password" is sent once for each of the two emails
    Then both answers have the same status and the same body

  @FR-AUTH-13 @P1 @api @D15
  Scenario: A reset request alone does not change the password
    Given a throwaway customer
    When "POST /users/forgot-password" is sent for that customer's email
    Then a login with the customer's own password still returns 200

  @FR-AUTH-14 @P1 @ui @negative
  Scenario Outline: A page that needs a session sends a guest to login
    Given a guest
    When the guest opens "<page>"
    Then the browser ends on "/auth/login"

    Examples:
      | page               |
      | /account           |
      | /account/profile   |
      | /account/invoices  |
      | /account/favorites |
      | /account/messages  |
      | /admin/dashboard   |

  @FR-AUTH-15 @P2 @ui
  Scenario: An admin who logs in lands on the admin dashboard
    Given the admin on the Login page with the admin email and password typed
    When the admin submits the login form
    Then the URL is "/admin/dashboard"
    And the user menu lists Dashboard, Brands, Categories, Products, Orders, Users, Messages, Settings

  @FR-AUTH-16 @P2 @api @negative
  Scenario: A disabled account cannot log in
    Given a throwaway customer whose "Enabled" flag an admin has switched off
    When the customer logs in with the correct password
    Then the answer has status 403
    And the answer is {"error":"Account disabled"}
    And the answer has no "access_token"

  @FR-AUTH-17 @P2 @ui
  Scenario: A page load with an expired token keeps the customer signed in
    Given a signed-in customer whose token is older than 300 seconds
    When the customer loads a page
    Then the app calls "GET /users/refresh"
    And the page is shown without the login form

  @FR-AUTH-17 @P2 @ui @negative @D50
  Scenario: Confirming an order with an expired token does not fail silently
    Given a signed-in customer at checkout step 4 with a successful payment check and a token older than 300 seconds
    When the customer clicks "Confirm"
    Then either the order is placed after a silent refresh or the customer is told to sign in again
    And the cart still holds its items if no order was placed
    And at most 1 invoice exists for that cart

  @FR-AUTH-18 @P3 @ui @manual
  Scenario: An admin cannot open the customer account pages
    Given a signed-in admin
    When the admin opens "/account"
    Then the browser ends on "/auth/login"

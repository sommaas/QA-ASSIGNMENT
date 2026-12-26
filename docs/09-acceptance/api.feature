# Acceptance scenarios: REST API (API-01 to API-22)
# Version 1.0, 2026-12-26. Source: docs/01-srs.md v1.4, section 4.
# "Owner" is the project account; "customer B" is a throwaway customer; every record named
# was created by the test. A tag @Dnn means the normal version is known to differ (SRS 7.1).

Feature: REST API
  The API validates its input and gives each caller only what that caller may see or change.

  @API-01 @P1 @api
  Scenario: Login issues a bearer token
    Given a registered customer
    When "POST /users/login" is sent with the customer's email and password
    Then the answer has status 200
    And "access_token" is a non-empty string, "token_type" is "bearer" and "expires_in" is 300

  # Equivalence partitioning: three kinds of invalid login
  @API-02 @P1 @api @negative
  Scenario Outline: Login rejects invalid credentials
    Given a throwaway customer
    When "POST /users/login" is sent with <body>
    Then the answer is 401 <answer>
    And the answer has no "access_token"

    Examples:
      | body                                             | answer                            |
      | an email that is not registered                  | {"error":"Unauthorized"}          |
      | the customer's email and a wrong password, once  | {"error":"Unauthorized"}          |
      | an empty body                                    | {"error":"Invalid login request"} |

  @API-03 @P1 @api
  Scenario: Registration creates a user
    Given a valid registration body with an email that is not registered
    When the body is sent to "POST /users/register"
    Then the answer has status 201
    And the answer has "id", "first_name", "last_name", "email" and "address"
    And the answer has no "password" field

  @API-03 @P1 @api @negative
  Scenario: Registration names the 4 required fields
    Given an empty registration body
    When the body is sent to "POST /users/register"
    Then the answer has status 422
    And the answer names exactly the keys "first_name", "last_name", "email" and "password"

  # Boundary value analysis on the first name length
  @API-03 @P1 @api @boundary
  Scenario Outline: Registration limits the first name to 40 characters
    Given a registration body that is valid except for its first name
    When the body is sent to "POST /users/register" with a first name of <length> characters
    Then the answer has status <status>

    Examples:
      | length | status |
      | 40     | 201    |
      | 41     | 422    |

  # Decision table: endpoint x token state -> 401
  @API-04 @P1 @api @negative
  Scenario Outline: A protected endpoint rejects a request without a valid token
    Given <token>
    When "<request>" is sent
    Then the answer is 401 {"message":"Unauthorized"}

    Examples:
      | token             | request         |
      | no token          | GET /users/me   |
      | no token          | GET /invoices   |
      | no token          | GET /favorites  |
      | no token          | POST /favorites |
      | no token          | GET /messages   |
      | a malformed token | GET /users/me   |
      | a malformed token | GET /invoices   |

  @API-05 @P1 @api @negative
  Scenario Outline: An admin endpoint rejects a customer token
    Given a customer token
    When "<request>" is sent
    Then the answer is 403 {"message":"Forbidden"}

    Examples:
      | request                           |
      | GET /users                        |
      | GET /reports/total-sales-of-years |

  # State transition: valid -> refreshed
  @API-06 @P2 @api
  Scenario: A refresh gives a new token and ends the old one
    Given a customer token
    When "GET /users/refresh" is sent with it
    Then the answer has status 200 with a new "access_token"
    And "GET /users/me" with the old token returns 401
    And "GET /users/refresh" with the old token returns 401 {"message":"Token is not valid"}

  # Boundary value analysis on the token age: the SRS fixes 290 and 310 seconds
  @API-06 @NFR-05 @P2 @api @boundary @slow
  Scenario Outline: A token expires after 300 seconds
    Given a customer token issued <age> seconds ago
    When "GET /users/me" is sent with it
    Then the answer has status <status>

    Examples:
      | age | status |
      | 290 | 200    |
      | 310 | 401    |

  @API-06 @P2 @api @slow
  Scenario: An expired token can still be refreshed once
    Given a customer token issued 310 seconds ago
    When "GET /users/refresh" is sent with it
    Then the answer has status 200 with a new "access_token"

  @API-06 @P2 @api @negative @D24
  Scenario Outline: A refresh without a valid token is refused
    Given <token>
    When "GET /users/refresh" is sent
    Then the answer has status 401

    Examples:
      | token             |
      | no token          |
      | a malformed token |

  @API-07 @P1 @api
  Scenario: Logout invalidates the token
    Given a customer token
    When "GET /users/logout" is sent with it
    Then the answer is 200 {"message":"Successfully logged out"}
    And "GET /users/me" with the same token returns 401

  @API-08 @P1 @api @smoke
  Scenario: The product list is paged
    Given the public API
    When "GET /products" is sent
    Then the answer has status 200 with "current_page", "data", "from", "to", "per_page", "total" and "last_page"
    And "per_page" is 9
    And "last_page" equals total divided by 9, rounded up

  @API-08 @P1 @api @boundary
  Scenario: Page 2 holds the next 9 products
    Given the IDs of the 9 products of page 1
    When "GET /products?page=2" is sent
    Then none of the returned IDs is one of page 1

  @API-08 @P1 @api @boundary
  Scenario: A page beyond the last page is empty
    Given the value of "last_page"
    When "GET /products" is sent for the page last_page + 1
    Then the answer has status 200
    And "data" is empty

  # Equivalence partitioning: one filter or sort per row
  @API-09 @P2 @api
  Scenario Outline: The product list can be filtered and sorted
    Given the public API
    When "GET /products" is sent with <parameter>
    Then every returned product over all pages <result>

    Examples:
      | parameter                              | result                                         |
      | by_category = one sub-category ID      | has that category                              |
      | by_brand = one brand ID                | has that brand                                 |
      | is_rental = true                       | has "is_rental" true                           |
      | sort = name,asc                        | follows the previous one in name order A to Z  |
      | sort = price,desc                      | has a price not above the previous one         |

  @API-09 @P2 @api @negative
  Scenario: An unknown sort value gives the default list
    Given the first page of "GET /products" with no parameter
    When "GET /products" is sent with a sort value that does not exist
    Then the answer has status 200
    And "data" equals that first page

  @API-09 @P2 @api @negative
  Scenario: A search with an empty term returns nothing
    Given the public API
    When "GET /products/search" is sent with an empty "q"
    Then the answer has status 200 with 0 products

  @API-09 @P2 @api
  Scenario: The QUERY method gives the same list as GET
    Given the answer of "GET /products" with by_category = one sub-category ID
    When "QUERY /products" is sent with the same filter in a JSON body
    Then the returned product IDs are the same

  @API-10 @P1 @api
  Scenario: A product can be read by ID
    Given the ID of a product of the list
    When "GET /products/{id}" is sent
    Then the answer has status 200 with "id", "name", "description", "price", "in_stock", "brand", "category" and "product_image"
    And "price" is a number and "in_stock" is a boolean

  @API-10 @P1 @api @negative
  Scenario: An unknown product ID is not found
    Given a product ID that does not exist
    When "GET /products/{id}" is sent
    Then the answer is 404 {"message":"Requested item not found"}

  # State transition: none -> created -> filled -> changed -> emptied -> deleted
  @API-11 @P1 @api
  Scenario: A cart is created and filled
    Given a new cart created with "POST /carts" (201 with "id")
    When "POST /carts/{id}" is sent with a product ID and the quantity 2
    Then the answer is 200 {"result":"item added or updated"}
    And "GET /carts/{id}" returns 200 with 1 cart item of quantity 2 for that product

  @API-11 @P1 @api
  Scenario: A cart line is changed and removed
    Given a cart with 2 items of a product
    When "PUT /carts/{id}/product/quantity" sets the quantity to 5
    Then the answer has status 200
    And "GET /carts/{id}" shows the quantity 5
    And "DELETE /carts/{id}/product/{productId}" then returns 204

  @API-11 @P1 @api
  Scenario: A deleted cart is gone
    Given a cart created by the test
    When "DELETE /carts/{id}" is sent
    Then the answer has status 204
    And "GET /carts/{id}" returns 404

  # Boundary value analysis (0, 1, 99, 100) and equivalence partitioning (not an integer, missing)
  @API-12 @P2 @api @boundary @negative
  Scenario Outline: The cart validates the quantity
    Given a cart created by the test and a product that is in stock
    When "POST /carts/{id}" is sent with the quantity <quantity>
    Then the answer has status <status>
    And the answer contains <message>

    Examples:
      | quantity | status | message                                           |
      | 0        | 422    | "The quantity field must be at least 1."          |
      | -1       | 422    | "The quantity field must be at least 1."          |
      | 1        | 200    | "item added or updated"                           |
      | 99       | 200    | "item added or updated"                           |
      | 100      | 422    | "The quantity field must not be greater than 99." |
      | 1.5      | 422    | "The quantity field must be an integer."          |
      | missing  | 422    | "The quantity field is required."                 |

  @API-12 @P2 @api @negative
  Scenario Outline: The cart rejects unknown IDs
    Given a cart created by the test
    When <request> is sent
    Then the answer has status <status>
    And the answer contains "<message>"

    Examples:
      | request                                        | status | message                             |
      | "POST /carts/{id}" with an unknown product ID   | 422    | The selected product id is invalid. |
      | "GET /carts/{unknown id}"                       | 404    | Requested item not found            |
      | "POST /carts/{unknown id}" with a valid product | 404    | Cart not found                      |

  @API-12 @P2 @api @boundary @negative @D30
  Scenario: The stored quantity of a line never exceeds 99
    Given a cart that holds 99 items of a product
    When 1 more item of the same product is added
    Then the stored quantity of that line is at most 99

  @API-12 @P2 @api @negative @D31
  Scenario: An out-of-stock product cannot be added through the API
    Given a cart created by the test and a product with "in_stock" false
    When "POST /carts/{id}" is sent with that product and the quantity 1
    Then the answer has status 422

  @API-13 @NFR-13 @P1 @api
  Scenario: An order is placed from a cart
    Given the owner's token, a cart with 2 items of one product, and a billing address whose city and state come from "GET /postcode-lookup"
    When "POST /invoices" is sent with that cart, that address and the payment method "cash-on-delivery"
    Then the answer has status 201 with "id" and an "invoice_number" that matches INV- followed by 10 digits
    And "user_id" is the owner's ID
    And "subtotal" and "total" both equal 2 × the product's price

  @API-13 @P1 @api @negative
  Scenario: An order needs a token
    Given no token and an order body that is valid
    When "POST /invoices" is sent
    Then the answer has status 401

  # Equivalence partitioning: one missing field per row
  @API-13 @P1 @api @negative
  Scenario Outline: An order names a missing field
    Given the owner's token and an order body that is valid except that it has no "<field>"
    When "POST /invoices" is sent
    Then the answer has status 422
    And the answer names the field "<field>"

    Examples:
      | field           |
      | cart_id         |
      | billing_street  |
      | billing_city    |
      | billing_country |
      | payment_method  |
      | payment_details |

  @API-13 @P1 @api @negative
  Scenario Outline: An order with invalid values is refused
    Given the owner's token and an order body that is valid except for <difference>
    When "POST /invoices" is sent
    Then the answer has status <status>
    And the answer contains "<message>"

    Examples:
      | difference                                         | status | message                                                                                                        |
      | a payment method outside the 5 values              | 422    | The selected payment method is invalid.                                                                        |
      | a city and state that do not come from the lookup  | 422    | The billing_country does not match the entered address. The city does not belong to the selected country.      |

  @API-13 @P1 @api @negative @D34
  Scenario Outline: An order needs a complete billing address
    Given the owner's token and an order body that is valid except that it has no "<field>"
    When "POST /invoices" is sent
    Then the answer has a status from 400 to 499
    And the owner has no new invoice

    Examples:
      | field               |
      | billing_postal_code |
      | billing_state       |

  @API-13 @P1 @api @negative @D35
  Scenario: An empty cart cannot be ordered
    Given the owner's token and a cart with 0 items
    When "POST /invoices" is sent for that cart
    Then the answer has a status from 400 to 499
    And the owner has no new invoice

  @API-13 @P1 @api @negative @D37
  Scenario: A cart cannot be ordered twice
    Given the owner's token and a cart that was already ordered once
    When "POST /invoices" is sent for that cart again
    Then the answer has a status from 400 to 499
    And the owner has exactly 1 invoice for that cart

  @API-13 @P1 @api @negative @D36
  Scenario Outline: A refused order leaves no invoice behind
    Given the owner's token and an order body that is valid except for <difference>
    When "POST /invoices" is sent
    Then the answer has status <status>
    And the owner has no new invoice

    Examples:
      | difference                                | status           |
      | a cart ID that does not exist             | 404              |
      | the credit card method with empty details | from 400 to 499  |

  @API-14 @P1 @api
  Scenario: A customer lists only their own invoices
    Given the owner with 1 order and customer B with no order
    When customer B sends "GET /invoices"
    Then the answer has status 200
    And no row has the owner's "user_id"

  @API-14 @NFR-06 @P1 @api @negative
  Scenario: A customer cannot read another customer's invoice
    Given an invoice of the owner, which the owner reads with 200
    When customer B sends "GET /invoices/{id}" for it
    Then the answer is 404 {"message":"Requested item not found"}

  @API-14 @P1 @api @negative
  Scenario: An invoice needs a token
    Given an invoice of the owner
    When "GET /invoices/{id}" is sent with no token
    Then the answer has status 401

  @API-14 @NFR-06 @P1 @api @negative @D41
  Scenario Outline: A customer cannot download another customer's invoice PDF
    Given an invoice of the owner, whose PDF status the owner reads with 200 or 400
    When customer B sends "<request>" for it
    Then the answer has status 403 or 404
    And the answer is no PDF file

    Examples:
      | request                                              |
      | GET /invoices/{invoice_number}/download-pdf          |
      | GET /invoices/{invoice_number}/download-pdf-status   |

  @API-15 @P1 @api
  Scenario: A customer reads their own user record
    Given a throwaway customer
    When the customer sends "GET /users/{own id}"
    Then the answer has status 200

  @API-15 @P1 @api
  Scenario: A customer updates their own record without a password field
    Given a throwaway customer
    When the customer sends "PUT /users/{own id}" with a new phone number and no "password" field
    Then the answer has status 200
    And "GET /users/me" shows the new phone number

  # Decision table: another customer x verb -> refusal, record unchanged
  @API-15 @NFR-06 @P1 @api @negative
  Scenario Outline: A customer cannot read or change another customer's record
    Given the owner's record, which the owner reads with 200
    When customer B sends "<verb> /users/{owner id}"
    Then the answer has status <status>
    And the owner's record is unchanged

    Examples:
      | verb   | status |
      | GET    | 404    |
      | PUT    | 403    |
      | PATCH  | 403    |
      | DELETE | 403    |

  @API-15 @P1 @api @negative
  Scenario: A customer cannot make themself an admin
    Given a throwaway customer
    When the customer sends "PATCH /users/{own id}" with the role "admin"
    Then "GET /users" with the customer's token still returns 403

  @API-16 @P2 @api
  Scenario: A customer adds, lists and deletes a favourite
    Given a throwaway customer and a product ID
    When the customer sends "POST /favorites" for that product
    Then the answer has status 201 with "id", "product_id" and "user_id"
    And "GET /favorites" lists exactly that favourite
    And "DELETE /favorites/{id}" then returns 204

  @API-16 @P2 @api @negative
  Scenario Outline: A favourite is unique and needs a real product
    Given a throwaway customer with 1 favourite
    When the customer sends "POST /favorites" for <product>
    Then the answer has status <status>
    And the answer contains "<message>"

    Examples:
      | product                    | status | message                             |
      | the same product again     | 409    | Duplicate Entry                     |
      | a product ID that is unknown | 422  | The selected product id is invalid. |

  @API-16 @NFR-06 @P2 @api @negative @D42
  Scenario Outline: A customer cannot read or delete another customer's favourite
    Given a favourite of the owner, which the owner lists with 200
    When customer B sends "<verb> /favorites/{id}" for it
    Then the answer has status 403 or 404
    And the owner's favourite still exists

    Examples:
      | verb   |
      | GET    |
      | DELETE |

  @API-17 @P2 @api
  Scenario: A customer's contact message is stored
    Given a signed-in customer
    When "POST /messages" is sent with a subject and a message of 50 characters
    Then the answer has status 200 with "id" and the "status" "NEW"

  @API-17 @P2 @api @boundary
  Scenario: A guest's contact message at the upper limits is stored
    Given no token
    When "POST /messages" is sent with a name, an email, a subject of 120 characters and a message of 250 characters
    Then the answer has status 200 with "id" and the "status" "NEW"

  # Boundary value analysis (251, 121) and equivalence partitioning (missing fields)
  @API-17 @P2 @api @boundary @negative
  Scenario Outline: A contact message is validated
    Given a signed-in customer
    When "POST /messages" is sent with <body>
    Then the answer has status 422
    And the answer contains "<message>"

    Examples:
      | body                                     | message                                                    |
      | no subject                               | The subject field is required.                             |
      | no message                               | The message field is required.                             |
      | a message of 251 characters              | The message field must not be greater than 250 characters. |
      | a subject of 121 characters              | The subject field must not be greater than 120 characters. |

  @API-17 @P2 @api @boundary @negative @D3
  Scenario: A message of 49 characters is refused by the API
    Given a signed-in customer
    When "POST /messages" is sent with a subject and a message of 49 characters
    Then the answer has status 422

  @API-17 @P2 @api @negative @D45
  Scenario: A guest message needs an email
    Given no token
    When "POST /messages" is sent with a name, a subject and a valid message but no "email"
    Then the answer has status 422

  @API-17 @P2 @api
  Scenario: A customer lists only their own messages
    Given a message of the owner and customer B with no message
    When customer B sends "GET /messages"
    Then the answer has status 200 with 0 messages

  @API-17 @NFR-06 @P2 @api @negative
  Scenario: A customer cannot read another customer's message
    Given a message of the owner, which the owner reads with its subject
    When customer B sends "GET /messages/{id}" for it
    Then the answer holds no field of the message

  # Decision table: error class -> status and body
  @API-18 @P2 @api @negative
  Scenario Outline: Error answers have a fixed status and body
    Given <caller>
    When "<request>" is sent
    Then the answer is <status> {"message":"<message>"}

    Examples:
      | caller            | request                     | status | message                                     |
      | no token          | GET /products/{unknown id}  | 404    | Requested item not found                    |
      | no token          | DELETE /products            | 405    | Method is not allowed for the requested route |
      | a malformed token | GET /users/me               | 401    | Unauthorized                                |
      | a customer token  | GET /users                  | 403    | Forbidden                                   |

  # Decision table: 1 rule per payment method with valid details
  @API-19 @P2 @api
  Scenario Outline: The payment check accepts valid details
    Given valid payment details for the method "<method>"
    When "POST /payment/check" is sent
    Then the answer is 200 {"message":"Payment was successful"}

    Examples:
      | method            |
      | bank-transfer     |
      | cash-on-delivery  |
      | credit-card       |
      | buy-now-pay-later |
      | gift-card         |

  @API-19 @P2 @api @negative
  Scenario Outline: The payment check rejects invalid card details
    Given credit card details that are valid except for <field>
    When "POST /payment/check" is sent
    Then the answer has status 422
    And the answer has a message under errors["payment_details.<key>"]

    Examples:
      | field                                             | key                |
      | a card number not in the form dddd-dddd-dddd-dddd | credit_card_number |
      | an expiry date before today                       | expiration_date    |

  @API-19 @P2 @api @negative @D4 @D38
  Scenario Outline: The payment check rejects an invalid request
    Given the public API
    When "POST /payment/check" is sent with <body>
    Then the answer has status 422

    Examples:
      | body                                              |
      | an empty body                                     |
      | a payment method outside the 5 values             |
      | buy-now-pay-later with 7 monthly installments     |

  # Decision table: caller -> answer, on a brand the test created
  @API-20 @P2 @api @negative
  Scenario Outline: Only an admin can delete a catalog record
    Given a brand created by the test
    When "DELETE /brands/{id}" is sent with <caller>
    Then the answer has status <status>

    Examples:
      | caller           | status |
      | no token         | 401    |
      | a customer token | 403    |
      | the admin token  | 204    |

  @API-20 @P2 @api @negative
  Scenario: A user that is still used cannot be deleted
    Given a throwaway customer who placed 1 order
    When an admin sends "DELETE /users/{id}" for that customer
    Then the answer has status 409
    And the answer contains "Seems like this customer is used elsewhere."

  @API-21 @P3 @api @manual
  Scenario: A guest order belongs to no customer
    Given no token and a valid order body with "guest_email", "guest_first_name" and "guest_last_name"
    When "POST /invoices/guest" is sent
    Then the answer has status 201
    And "user_id" is null

  # Decision table: caller x record -> answer
  @API-22 @P1 @api @negative @D44 @D20
  Scenario Outline: A catalog record cannot be created or changed without a token
    Given no token
    When "<request>" is sent with a unique name and slug
    Then the answer has status 401
    And no such record exists afterwards

    Examples:
      | request                           |
      | POST /brands                      |
      | POST /categories                  |
      | PUT /brands/{id of an own brand}  |
      | PUT /categories/{id of an own category} |
      | PUT /products/{an unknown id}     |
      | PATCH /products/{an unknown id}   |

  @API-22 @P1 @api @negative
  Scenario Outline: A customer cannot create or change a catalog record
    Given a customer token
    When "<request>" is sent with a unique name and slug
    Then the answer has status 403
    And no such record exists afterwards

    Examples:
      | request          |
      | POST /brands     |
      | POST /categories |
      | PUT /brands/{id of an own brand} |
      | PUT /categories/{id of an own category} |
      | PUT /products/{an unknown id} |
      | PATCH /products/{an unknown id} |

  @API-22 @P1 @api @negative
  Scenario Outline: An order or a message of a customer cannot be changed without a token
    Given no token and <record> of the project account
    When "<request>" is sent
    Then the answer has status 401
    And the record is unchanged

    Examples:
      | record    | request                   |
      | an order  | PUT /invoices/{id}/status |
      | a message | PUT /messages/{id}/status |
      | a message | POST /messages/{id}/reply |

  @API-22 @P1 @api
  Scenario: An admin creates a catalog record
    Given the admin token
    When "POST /brands" is sent with a unique name and slug
    Then the answer has a status from 200 to 299
    And the brand can be read by its ID

  @API-22 @NFR-06 @P1 @api @negative @D40
  Scenario: A customer cannot change the status of another customer's order
    Given an order of the owner with a known status
    When customer B sends "PUT /invoices/{id}/status" with the status "ON_HOLD"
    Then the answer has status 403
    And the order's status is unchanged

  @API-22 @NFR-06 @P1 @api @negative @D43
  Scenario Outline: A customer cannot change or answer another customer's message
    Given a message of the owner with the status "NEW" and 0 replies
    When customer B sends "<request>" for it
    Then the answer has status 403
    And the message still has the status "NEW" and 0 replies

    Examples:
      | request                    |
      | PUT /messages/{id}/status  |
      | POST /messages/{id}/reply  |

  # Boundary value analysis on the status message length (5 to 50 characters) and a value outside the list
  @API-22 @P1 @api @boundary @negative
  Scenario Outline: An order status change is validated
    Given the admin token and an order of the owner
    When "PUT /invoices/{id}/status" is sent with <body>
    Then the answer has status <status>

    Examples:
      | body                                                   | status |
      | a status outside the 5 values                          | 422    |
      | a listed status and a status message of 4 characters   | 422    |
      | a listed status and a status message of 5 characters   | 200    |
      | a listed status and a status message of 50 characters  | 200    |
      | a listed status and a status message of 51 characters  | 422    |

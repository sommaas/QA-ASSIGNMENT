# Acceptance scenarios: product details (PROD)
# Version 1.0, 2026-12-26. Source: docs/01-srs.md v1.4, section 3.3.
# A tag @Dnn means the normal version is known to differ (SRS 7.1, possible defect Dnn).

Feature: Product details
  A user sees a product's data and can choose a quantity or add the product to favourites.

  @FR-PROD-01 @P1 @ui
  Scenario: The details page shows the product data
    Given a product read through "GET /products/{id}"
    When a guest opens that product's details page
    Then the page shows the same name and price as the API answer
    And the page shows a description, a CO₂ badge and a "Specifications" table

  # Boundary value analysis on the quantity: 1 and 99 are the limits
  @FR-PROD-02 @P2 @ui @boundary
  Scenario Outline: The quantity buttons stop at the limits
    Given a guest on a product's details page with the quantity <start>
    When the guest clicks "<button>"
    Then the quantity is <result>

    Examples:
      | start | button            | result |
      | 1     | Increase quantity | 2      |
      | 1     | Decrease quantity | 1      |
      | 99    | Increase quantity | 99     |
      | 99    | Decrease quantity | 98     |

  @FR-PROD-02 @P2 @ui @boundary @negative
  Scenario Outline: A typed quantity outside 1 to 99 is corrected
    Given a guest on a product's details page
    When the guest types <typed> as the quantity and leaves the field
    Then the quantity is <shown>

    Examples:
      | typed | shown |
      | 100   | 99    |
      | 0     | 1     |
      | -1    | 1     |
      | 1.5   | 1     |

  @FR-PROD-03 @P3 @ui @manual
  Scenario: The page shows related products
    Given a product and the list returned by "GET /products/{id}/related"
    When a guest opens that product's details page
    Then the section "Related products" lists the products of that answer

  @FR-PROD-04 @P1 @ui @negative
  Scenario: An out-of-stock product cannot be added to the cart
    Given a product with "in_stock" false, found through the API
    When a guest opens that product's details page
    Then the label "Out of stock" is shown
    And the "Add to cart" button, the quantity field and both quantity buttons are disabled

  @FR-PROD-05 @P2 @ui
  Scenario: A customer adds a product to favourites
    Given a signed-in customer on the details page of a product that is not a favourite yet
    When the customer clicks "Add to favourites"
    Then the message "Product added to your favorites list." is shown
    And the product is listed under "/account/favorites"

  @FR-PROD-06 @P2 @ui @negative
  Scenario: A guest cannot add favourites
    Given a guest on a product's details page
    When the guest clicks "Add to favourites"
    Then the message "Unauthorized, can not add product to your favorite list." is shown
    And "POST /favorites" returns 401

  @FR-PROD-07 @P3 @ui @negative @manual @D29
  Scenario: An unknown product ID does not show a broken page
    Given a product ID that does not exist
    When a guest opens "/product/<that ID>"
    Then no "Add to cart" button is shown
    And a message says that the product was not found

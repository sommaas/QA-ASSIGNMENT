# Acceptance scenarios: product catalog (CAT)
# Version 1.0, 2026-12-26. Source: docs/01-srs.md v1.4, section 3.2.
# The home page always applies two hidden limits: price from 1 to 100 and no rental items.
# Other users of the demo add products, so no scenario states a fixed total count.
# A tag @Dnn means the normal version is known to differ (SRS 7.1, possible defect Dnn).

Feature: Product catalog
  A user can browse, search, sort and filter the products.

  @FR-CAT-01 @P1 @ui @smoke
  Scenario: The home page lists products as cards
    Given a guest
    When the guest opens the home page
    Then the first page shows 9 cards
    And each card has an image, a name, a price in the format "$<number with 2 decimals>" and a CO₂ badge
    And no card is a rental item
    And no price is below 1 or above 100

  @FR-CAT-02 @P1 @ui
  Scenario: The next page shows other products
    Given a guest on page 1 of the home page
    When the guest clicks "»"
    Then page 2 is shown
    And its first product differs from the first product of page 1

  @FR-CAT-02 @P1 @ui @boundary
  Scenario Outline: The paging buttons are disabled at the ends of the list
    Given a guest on the <page> page of the home page
    When the page has loaded
    Then the button "<button>" is disabled

    Examples:
      | page  | button |
      | first | «      |
      | last  | »      |

  @FR-CAT-03 @P1 @ui
  Scenario: A search shows its caption, its count and only matching names
    Given a guest on the home page
    When the guest searches for "hammer"
    Then the caption "Searched for: hammer" is shown
    And the count line reads "<n> products found for 'hammer'" where n is the number of cards over all pages
    And every card's name contains "hammer" in any letter case

  # Equivalence partitioning by the position of the term in a product name.
  # Oracle: the expected list is computed from all products read through GET /products.
  @FR-CAT-03 @P1 @api
  Scenario Outline: A search returns every product whose name contains the term
    Given the names of all products read through "GET /products"
    When "GET /products/search" is sent with a term that is <position>
    Then every returned name contains the term in any letter case
    And every product whose name contains the term is returned

    Examples:
      | position                               |
      | a whole word of a name                 |
      | the start of a word of a name          |
      | a whole word of a name in upper case   |
      | the start of a word of a name in upper case |
      | letters that are in no name            |

    @D18
    Examples: positions where the normal version misses products
      | position                     |
      | the end of a word of a name  |
      | the inside of a word of a name |
      | the end of a word of a name in upper case |
      | the inside of a word of a name in upper case |

  @FR-CAT-04 @P2 @ui @negative
  Scenario: A search with no match says so
    Given a guest on the home page
    When the guest searches for "zzzznotfound"
    Then the text "There are no products found." is shown
    And 0 cards are shown

  @FR-CAT-05 @P2 @ui
  Scenario: A search can be reset
    Given a guest who searched for "hammer" on the home page
    When the guest clicks the reset button "X"
    Then the search box is empty
    And the first page of the default list with 9 cards is shown

  @FR-CAT-06 @P2 @ui
  Scenario Outline: A user sorts by name
    Given a guest on the home page
    When the guest chooses the sort order "<option>"
    Then the names over all pages are in <order> order, ignoring letter case

    Examples:
      | option       | order      |
      | Name (A - Z) | ascending  |
      | Name (Z - A) | descending |

  @FR-CAT-07 @P2 @ui
  Scenario Outline: A user sorts by price
    Given a guest on the home page
    When the guest chooses the sort order "<option>"
    Then the prices over all pages never <change> from one card to the next

    Examples:
      | option              | change   |
      | Price (Low - High)  | decrease |
      | Price (High - Low)  | increase |

  @FR-CAT-08 @P1 @ui
  Scenario: A user filters by a category
    Given a guest on the home page
    When the guest ticks the category "Hammer"
    Then every product shown over all pages has the category "Hammer"

  @FR-CAT-08 @P1 @ui
  Scenario: Ticking a parent category ticks its sub-categories
    Given a guest on the home page
    When the guest ticks a parent category
    Then every sub-category of that parent is ticked
    And every product shown over all pages has one of those sub-categories

  @FR-CAT-08 @P1 @ui
  Scenario: Unticking a category restores the list
    Given a guest on the home page with the category "Hammer" ticked
    When the guest unticks "Hammer"
    Then the first page shows 9 cards again

  @FR-CAT-09 @P2 @ui
  Scenario: A user filters by brand
    Given a guest on the home page
    When the guest ticks one brand
    Then every product shown over all pages has that brand

  @FR-CAT-09 @P2 @ui
  Scenario: A brand filter combines with a category filter
    Given a guest on the home page with the category "Hammer" ticked
    When the guest ticks one brand
    Then every product shown has that brand and the category "Hammer"

  # Boundary value analysis: a product priced exactly at the minimum and at the maximum of the range
  @FR-CAT-10 @P2 @api @boundary
  Scenario: Both limits of a price range are inclusive
    Given a product whose price p was read through "GET /products"
    When the list is requested with "between=price,p,p"
    Then that product is returned
    And every returned product has the price p

  @FR-CAT-10 @P2 @api
  Scenario: A price range shows only products inside it
    Given two prices min and max read through "GET /products" with min lower than max
    When the list is requested with "between=price,min,max"
    Then every returned product over all pages has min ≤ price ≤ max

  @FR-CAT-10 @P2 @ui
  Scenario: The home page starts with the price range 1 to 100
    Given a guest
    When the guest opens the home page and reads the cards of all pages
    Then every card shows a price from 1 to 100
    And the number of cards equals the number of products that "GET /products?between=price,1,100" returns

  @FR-CAT-11 @P3 @ui @manual
  Scenario: A user shows only eco-friendly products
    Given a guest on the home page
    When the guest ticks "Show only eco-friendly products"
    Then every card shown has the "ECO" badge

  @FR-CAT-12 @P2 @ui
  Scenario: A user opens a category page from the menu
    Given a guest on the home page
    When the guest chooses Categories, then "Hand Tools"
    Then the URL is "/category/hand-tools"
    And the heading is "Category: Hand Tools"
    And every product shown has a sub-category of "Hand Tools"

  @FR-CAT-13 @P3 @ui @manual
  Scenario: A user sees rental items
    Given a guest on the home page
    When the guest chooses Categories, then "Rentals"
    Then the URL is "/rentals"
    And the heading is "Rentals"
    And every product shown has "is_rental" true

  @FR-CAT-14 @P2 @ui
  Scenario: An out-of-stock product is marked in the list
    Given a product with "in_stock" false, found through the API
    When a guest opens the list page that holds that product
    Then the product's card shows the label "Out of stock"

  @FR-CAT-15 @P3 @ui @manual
  Scenario Outline: A user sorts by CO₂ rating
    Given a guest on the home page
    When the guest chooses the sort order "<option>"
    Then the CO₂ badges over all pages run from <first> to <last>

    Examples:
      | option               | first | last |
      | CO₂ Rating (A - E)   | A     | E    |
      | CO₂ Rating (E - A)   | E     | A    |

  @FR-CAT-16 @P3 @ui @manual
  Scenario: A user compares 2 products
    Given a guest who clicked "Compare" on 2 cards and sees the bar "2 product(s) selected"
    When the guest clicks "Compare Now"
    Then the URL is "/comparison"
    And the heading is "Product Comparison"
    And both products are shown

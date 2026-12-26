# Acceptance scenarios: contact (CON)
# Version 1.0, 2026-12-26. Source: docs/01-srs.md v1.4, section 3.7.
# A contact message cannot be deleted, so each scenario that sends one counts against the
# data budget of the QA strategy (section 7.1).
# A tag @Dnn means the normal version is known to differ (SRS 7.1, possible defect Dnn).

Feature: Contact
  A guest or a customer can send a message to the shop.

  @FR-CON-01 @P2 @ui
  Scenario: A guest sends a contact message
    Given a guest on the Contact page with a first name, a last name, a valid email, a subject and a message of 50 characters
    When the guest clicks "Send"
    Then the text "Thanks for your message! We will contact you shortly." is shown
    And the form is hidden
    And "POST /messages" returns 200

  @FR-CON-02 @P2 @ui @negative
  Scenario: The contact form rejects empty required fields
    Given a guest on the Contact page with all fields empty
    When the guest clicks "Send"
    Then these 5 messages are shown:
      | First name is required |
      | Last name is required  |
      | Email is required      |
      | Subject is required    |
      | Message is required    |

  # Boundary value analysis on the message length: limits 50 and 250 characters
  @FR-CON-03 @P2 @ui @boundary @negative
  Scenario: A message of 49 characters is refused by the form
    Given a guest on the Contact page with all fields valid except a message of 49 characters
    When the guest clicks "Send"
    Then the form shows "Message must be minimal 50 characters"
    And no "POST /messages" request is sent

  @FR-CON-03 @P2 @ui @boundary @negative @D46
  Scenario: A message of 251 characters is refused with a message
    Given a guest on the Contact page with all fields valid except a message of 251 characters
    When the guest clicks "Send"
    Then the form shows a message that names the limit of 250 characters
    And no "POST /messages" request is sent

  # TC-R1 finding 10: the limit of the form is tried on the form; the API limits are in api.feature
  @FR-CON-03 @P2 @ui @boundary
  Scenario: A message of 250 characters is accepted by the form
    Given a guest on the Contact page
    When the guest sends the form with valid data and a message of 250 characters
    Then the text "Thanks for your message! We will contact you shortly." is shown

  @FR-CON-04 @P3 @ui @manual
  Scenario: A signed-in customer does not re-enter name and email
    Given a signed-in customer
    When the customer opens the Contact page
    Then the form shows only Subject, Message and Attachment

  @FR-CON-05 @P2 @ui
  Scenario: A sent message reaches the admin
    Given a contact message sent by a customer through the API with a unique subject
    When an admin opens "/admin/messages"
    Then a row shows the sender's name, that subject and the status "NEW"

  @FR-CON-06 @P3 @ui @manual @negative
  Scenario: A file that is not empty is refused as an attachment
    Given a signed-in customer on the Contact page with a valid subject and message and a ".txt" file that is not empty chosen
    When the customer clicks "Send"
    Then the form shows "File should be empty."
    And no "POST /messages" request is sent

# BUG-12 — The contact form accepts an email address without "@" and shows the success text: the message is stored with an address that cannot receive a reply

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-12 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | FR-CON-01 |
| Severity | Major |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

The contact form accepts an email address without "@" and shows the success text: the message is stored with an address that cannot receive a reply

## SRS ID

FR-CON-01

## Severity

Major — the sender sees "Thanks for your message! We will contact you shortly." but the shop cannot answer, because the stored email address is not an email address.

## Environment

| Item | Value |
| ----- | ----- |
| UI under test (buggy version) | https://with-bugs.practicesoftwaretesting.com |
| API under test (buggy version) | https://api-with-bugs.practicesoftwaretesting.com |
| Reference (normal version) | https://practicesoftwaretesting.com, https://api.practicesoftwaretesting.com |
| Browser | Chromium (Playwright 1.66, headless), viewport 900 × 900 pixels |
| Date | 2026-12-26 |

## Preconditions

- The user is a guest (not signed in).
- No other data is needed.

## Steps to reproduce

1. Open `https://with-bugs.practicesoftwaretesting.com/#/contact`.
2. Type "Qa" in "First name" (`data-test="first-name"`).
3. Type "Hunter" in "Last name" (`data-test="last-name"`).
4. Type "qa-not-an-email" in "Email address" (`data-test="email"`).
5. Choose "Webmaster" in "Subject" (`data-test="subject"`).
6. Type this text of 60 characters in "Message" (`data-test="message"`): `Qa hunt message 1798301093296 xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`
7. Leave "Attachment" empty. Click "Send" (`data-test="contact-submit"`).

## Expected result

FR-CON-01: "With first name, last name, a valid email, a subject and a message of 50 to 250 characters, clicking Send shows "Thanks for your message! We will contact you shortly.", hides the form, and `POST /messages` returns 200"

"qa-not-an-email" is not a valid email. So after step 7 the form stays on the page, the message "Email format is invalid" is shown under "Email address", and no `POST /messages` request is sent.

## Actual result on the buggy version

| Step | What happened |
| ----- | ----- |
| 4 | No message under "Email address". The field is treated as valid |
| 7 | The form is hidden and the page shows "Thanks for your message! We will contact you shortly." |
| 7 | `POST /messages` → 200. The answer holds `"email":"qa-not-an-email"`, `"status":"NEW"` and a new message ID |

The message is stored with the email "qa-not-an-email".

Reproduced 2 times on 2026-12-26:

| Time (UTC) | Email typed | Result |
| ----- | ----- | ----- |
| 15:43 | "qa-not-an-email" | "Thanks for your message! We will contact you shortly.", `POST /messages` → 200, message ID 15 |
| 16:04 | "qa-not-an-email" | "Thanks for your message! We will contact you shortly.", `POST /messages` → 200, message ID 1 (the buggy database was reset at about 16:01 UTC) |

## Result of the same steps on the normal version

Run on 2026-12-26 at 16:05 UTC on `https://practicesoftwaretesting.com/contact` with the same data:

| Step | What happened |
| ----- | ----- |
| 7 | The form stays on the page. The message "Email format is invalid" is shown under "Email address" |
| 7 | No request to `POST /messages` |

The normal version does not send a message with an email that has no "@". The normal version meets FR-CON-01 for this input.

## Evidence

`docs/defects/evidence/BUG-12.png` — the buggy contact form before "Send" with the email "qa-not-an-email" (left), and the page after "Send" with "Thanks for your message! We will contact you shortly." (right).

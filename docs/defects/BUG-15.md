# BUG-15 — The contact form sends a message with an attachment that is not empty, and its hint names other file rules than the requirement

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-15 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | FR-CON-06 |
| Severity | Minor |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

The contact form sends a message with an attachment that is not empty, and its hint names other file rules than the requirement

## SRS ID

FR-CON-06

## Severity

Minor — the file rule and the hint differ from the requirement (priority P3); a file with content is accepted by the server (200), but no data is lost and the message is still sent.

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
- A text file `qa-note.txt` with a size of 20 bytes exists (20 times the letter "a").

## Steps to reproduce

1. Open `https://with-bugs.practicesoftwaretesting.com/#/contact`.
2. Read the hint under "Attachment".
3. Type "Qa" in "First name" (`data-test="first-name"`) and "Hunter" in "Last name" (`data-test="last-name"`).
4. Type "qa1798301100040@example.com" in "Email address" (`data-test="email"`).
5. Choose "Webmaster" in "Subject" (`data-test="subject"`).
6. Type this text of 60 characters in "Message" (`data-test="message"`): `Qa hunt message 1798301100040 xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`
7. Choose the file `qa-note.txt` (20 bytes) in "Attachment" (`data-test="attachment"`).
8. Click "Send" (`data-test="contact-submit"`).

## Expected result

FR-CON-06: "The form has a file field "Attachment" with the hint "Only files with the txt extension are allowed, and files must be 0kb."; a file that is not empty → "File should be empty." and nothing is sent"

So step 2 shows the hint "Only files with the txt extension are allowed, and files must be 0kb.", and after step 8 the form stays on the page, the message "File should be empty." is shown, and no request is sent to `POST /messages` or to `POST /messages/{messageId}/attach-file`.

## Actual result on the buggy version

| Step | What happened |
| ----- | ----- |
| 2 | The hint is "Only files with the txt, pdf or jpg extension are allowed, and files must be smaller than 500KB." |
| 8 | No message "File should be empty.". The form is hidden and the page shows "Thanks for your message! We will contact you shortly." |
| 8 | `POST /messages` → 200 (new message with status "NEW"), then `POST /messages/<new ID>/attach-file` → 200 `{"success":"true"}` |

The file of 20 bytes is sent and accepted.

Reproduced 2 times on 2026-12-26:

| Time (UTC) | File | Result |
| ----- | ----- | ----- |
| 15:45 | `qa-note.txt`, 20 bytes | "Thanks for your message! We will contact you shortly.", `POST /messages` → 200 (message ID 21), `POST /messages/21/attach-file` → 200 `{"success":"true"}` |
| 16:05 | `qa-note.txt`, 20 bytes | "Thanks for your message! We will contact you shortly.", `POST /messages` → 200 (message ID 2), `POST /messages/2/attach-file` → 200 `{"success":"true"}` (the buggy database was reset at about 16:01 UTC) |

## Result of the same steps on the normal version

Run on 2026-12-26 at 16:05 UTC on `https://practicesoftwaretesting.com/contact` with the same data and the same file:

| Step | What happened |
| ----- | ----- |
| 2 | The hint is "Only files with the txt extension are allowed, and files must be 0kb." |
| 8 | The form stays on the page. The message "File should be empty." is shown |
| 8 | No request to `POST /messages` and no request to `POST /messages/{messageId}/attach-file` |

The normal version meets FR-CON-06 for a file that is not empty.

## Evidence

`docs/defects/evidence/BUG-15.png` — the buggy contact form before "Send" with the file `qa-note.txt` chosen and the hint "Only files with the txt, pdf or jpg extension are allowed, and files must be smaller than 500KB." (left), and the page after "Send" with "Thanks for your message! We will contact you shortly." (right).

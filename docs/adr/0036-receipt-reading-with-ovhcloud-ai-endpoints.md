# Receipt reading: a vision model on OVHcloud AI Endpoints proposes, people decide

On a shared receipt everyone pays for their own items. Users want to work that out on the photo instead of on paper, and not to retype twenty lines. The app lets people put amounts on the receipt photo by hand, and can have the **receipt lines** read from it (GLOSSARY).

- **A vision model reads the receipt in one request**, through OVHcloud's OpenAI-compatible API with a JSON schema for the answer. It understands the layout (quantities, discounts), reads non-Latin receipts, names the items in the app's language and gives each line's place on the photo.
- **The provider is behind a port**, `ReceiptReader`, like the photo bucket (ADR-0006). Model and address are configuration (`OVH_AI_*`), because hosted models are retired after a few months. Without a key the feature is off, and `receiptReading` in `/flags` tells the app.
- **OVHcloud, because it is an EU company that runs the models in the EU** (Gravelines, France) and states that it does not store the data. Receipts can show shops, dates and card digits.
- **The model only proposes.** Its answer is checked and normalised in code: amounts are decimal strings turned into minor units without floats (ADR-0003), a discount is taken off its line, and lines that don't add up to the total are shown to the user, never corrected silently. Nothing is assigned or saved by the model.
- **The photo is sent only when the user taps "Odczytaj kwoty"**, and the screen says where it goes. The API sends the photo, the language and the currency, never names or ids. (Since [ADR-0038](./0038-receipt-photos-checked-by-a-vision-model.md) a small copy is also sent when a photo is added, to check that it shows a receipt.)
- **The reading is not stored.** It lives in the open form. The saved expense is an ordinary `commonPlusPersonal` split, so there is no data model change and older app versions show it (ADR-0033). The table `receipt_readings` holds only who asked, when, the outcome, the model and the tokens used, for the limits and the admin panel. The account is removed from a row after 30 days or with the account; the row is deleted after 12 months.
- **Reading is a premium feature** ([ADR-0037](./0037-premium-access-one-time-purchase.md)); typing by hand is free.
- **Typing by hand is a full mode, not a fallback screen**: it works offline, without the provider and with receipts the model can't read.

## Considered Options

- **Own OCR service (PaddleOCR, RapidOCR) in Python**: rejected for now. In a trial on two Greek receipts it found every amount but lost minus signs on discounts and could not read the names with its default model. It needs a parser for every receipt layout and a second service to run. Worth another look with heavy use.
- **Tesseract in Node**: rejected. It read 0 of 6 and 5 of 23 amounts right in the same trial.
- **OCR on the phone (ML Kit)**: rejected. Its documentation does not list Greek, and the layout parsing would still be ours.
- **Mistral OCR, Azure's receipt model**: not chosen. Mistral is the second candidate behind the same port; Azure is a US provider.
- **Saving the receipt lines with the expense**: later. It needs a data model for the items and a way to keep them in step with edits from older app versions.

## Consequences

- OVHcloud processes receipt photos for us: it is listed in the privacy policy, and a data processing agreement is needed.
- Editing a saved expense starts the amounts on the photo from scratch.
- Every reading costs money, so it is limited in any 24 hours per account and for all accounts together (`RECEIPT_READING_LIMITS`, overridden by `RECEIPT_READINGS_*`). The total limit is the one that caps the bill: accounts are free to make, and deleting one resets its own limit. The price is that one abuser with many accounts can use up everyone's readings for a day; typing by hand still works.
- The model was not compared with others on real receipts before the choice. `ovh.live.test.ts` runs the real adapter on a photo; use it before changing the model.

# Tolulope & Samuel · Find your seat

Guest webpage: https://oomotuyi.github.io/wedding-seating/

A static, mobile-friendly wedding seating search in deep plum, mauve violet, dusty pink, lavender and lilac. No Google authorization, Apps Script, backend, build step or live connection is required.

## Guest experience

- Search by guest name, family name, part of a name or an approved alias.
- View the matching table and the full seating chart.
- Split bookings, such as Falayes at Tables 1 and 6, show both matches and direct the guest to an usher.
- Print or save the current on-page seating chart as a PDF.
- No analytics or remote fonts; search text stays in the browser.

## Publish

GitHub Pages must use **Deploy from a branch → main → /(root)**. Commits to main trigger the Pages deployment. Wait for the **pages build and deployment** workflow to succeed, then test the guest URL.

## Update the final seating list

This is an uploaded static list. Editing the Google Sheet does **not** automatically change the website.

When the final arrangement is supplied, update `snapshot.js` and its name aliases, run `node tests/check.cjs`, and increase the `snapshot.js` version query in `index.html`. Keep the Google Sheet, seating poster PDF and preview image aligned with that same arrangement. The QR code does not change as long as the webpage address stays the same.

The current saved arrangement has **200 guests at 20 tables, exactly 10 per table**. Pastor Tayo Fasan, Pastor Gabriel Adeneye & Family, Gbolade, Reverend/Reverend (Mrs), and Nathan Adair are at Table 2. Longe, Ibiyemi, Ogunbowales and Ajiboye are at Table 3. Akinpelumi is at Table 5.

## Files

- `snapshot.js`: seating-only public data and name aliases.
- `core.js`: validation and lookup logic.
- `app.js`, `index.html`, `style.css`: website.
- `assets/seating-qr.svg`: QR linking to the fixed guest address.
- `tests/check.cjs`: functional checks.

The static page contains only seating names, party sizes, table assignments and search aliases. It does not publish the wedding workbook, categories, phone numbers or planning notes. The `noindex` setting discourages search indexing; the guest page remains public.

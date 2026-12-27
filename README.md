# Tolulope & Samuel · Find your seat

Wedding seating search, styled in deep plum, mauve violet, dusty pink, lavender and lilac. No dependencies or build step.

Planned guest URL: https://oomotuyi.github.io/wedding-seating/

## Publish on GitHub Pages

Repository **Settings → Pages → Build and deployment → Source: Deploy from a branch → main → /(root) → Save**. Wait for the Pages deployment to finish. Test the published URL before printing the QR code in `assets/seating-qr.svg`.

## Connect live Google Sheet updates

1. Open your wedding Google Sheet. Select **Extensions → Apps Script**.
2. Replace the contents of **Code.gs** with [google-apps-script/Code.gs](google-apps-script/Code.gs) from this repository. Save the project as **Wedding Seating Lookup**.
3. Select **Deploy → New deployment → Web app**. Set **Execute as: Me**, **Who has access: Anyone**. Authorize the Google account that already has access to the wedding workbook. The code only reads data, although Google's Spreadsheet service requests its standard spreadsheet permission.
4. Copy the **Web app URL ending in /exec**. Send it back in this chat, or put it in `sourceUrl` in [config.js](config.js). Do not paste the editor URL or a deployment ID alone.
5. Open the `/exec` URL in a signed-out/private browser window. It should return `ok: true` and seating data without asking guests to sign in. The webpage should then show **Live seating list**.

The web app publishes only guest/family labels, party sizes, table numbers and search aliases. Your workbook remains private. No phone numbers, categories, planning notes, other sheets, credentials or write operations are exposed by the feed.

Until `sourceUrl` is configured and successfully tested, search uses the saved list and explicitly says **live updates not connected**. It must not be described as synchronized yet.

## Make seating changes

Edit the **Wedding Seating Plan** tab. Each table section has ten family/party rows and a **People** count. The feed validates exactly 20 tables of 10 guests; incomplete or invalid changes are not served as a successful update. Website visitors get fresh data when opening the page, returning to it, selecting Refresh, and once per minute while it is open. If a connection fails, the last good saved list is marked as a saved copy; guests are directed to an usher for confirmation.

Use **Guest Search Aliases** to link an individual name to a family booking. Column A is the individual/search name; B must match the chart label; C is the table number (required for a split family). Aliases do not add seats. The Falayes booking is split across Tables 1 and 6; searching the family name shows both tables and directs the guest to an usher. Add individual aliases once those names are confirmed. The generic **Friends** label at Table 8 also needs real names/aliases.

Search and the on-page full seating chart always use the same loaded dataset. **Print / save PDF** prints that current list. Separately saved poster PDFs/images are snapshots and need regeneration after future seating changes; editing this website does not automatically replace those saved files.

## Files and checks

- `index.html`, `style.css`, `core.js`, `app.js`: guest experience.
- `snapshot.js`: checked seating-only fallback, containing 200 guests and 20 tables.
- `config.js`: public feed URL; no secrets.
- `google-apps-script/`: Google-side read-only feed.
- `tests/check.cjs`: `node tests/check.cjs` tests lookup, split-family ambiguity, aliases, table totals, invalid edits and JSONP callback validation.
- `assets/seating-qr.svg`: fixed link to the guest page; it does not encode the guest list. It remains valid when seating is changed at the same URL.

No analytics or remote font services are used. Guest search text stays in the browser. `noindex` discourages indexing; this is a public guest-facing page, not an access-control mechanism.

/* Read-only public seating feed. Deploy as owner; access: Anyone.
 * Only party names, party sizes, table numbers and approved search aliases leave Google.
 * This endpoint never returns categories, phone numbers, notes, other tabs or tokens.
 */
const SEATING_SPREADSHEET_ID = '1vUijwpX-3uddpaIcPzBIPslueFYhyK7v59rUI8SzoU8';
const PLAN_TAB = 'Wedding Seating Plan';
const ALIASES_TAB = 'Guest Search Aliases';

function doGet(event) {
  const callback = String(event && event.parameter && event.parameter.callback || '');
  if (callback && !/^weddingSeatingCallback_[0-9]+_[0-9]+$/.test(callback)) {
    return ContentService.createTextOutput('{"ok":false,"error":"Invalid callback"}').setMimeType(ContentService.MimeType.JSON);
  }
  let response;
  try { response = { ok: true, data: readSeating_() }; }
  catch (error) {
    console.error(error && error.message);
    response = { ok: false, error: 'Seating is temporarily unavailable. Please ask an usher.' };
  }
  const json = JSON.stringify(response).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return ContentService.createTextOutput(callback ? callback + '(' + json + ');' : json)
    .setMimeType(callback ? ContentService.MimeType.JAVASCRIPT : ContentService.MimeType.JSON);
}

function normalize_(value) {
  return String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

function readSeating_() {
  const workbook = SpreadsheetApp.openById(SEATING_SPREADSHEET_ID);
  const sheet = workbook.getSheetByName(PLAN_TAB);
  if (!sheet) throw new Error('Missing seating plan');
  const values = sheet.getRange('A1:K107').getValues();
  const tables = [], numbers = new Set();
  for (let row = 0; row < values.length; row++) {
    for (const col of [0, 4, 8]) {
      const match = String(values[row][col] || '').trim().match(/^Table\s+(\d+)$/i);
      if (!match) continue;
      const number = Number(match[1]);
      if (!Number.isInteger(number) || number < 1 || numbers.has(number)) throw new Error('Invalid table number');
      numbers.add(number);
      if (!values[row + 1] || values[row + 1][col] !== 'Guest / Family' || values[row + 1][col + 2] !== 'People') throw new Error('Unexpected seating layout');
      const parties = [], names = new Set();
      for (let offset = 2; offset <= 11; offset++) {
        const cells = values[row + offset] || [];
        const name = String(cells[col] || '').trim(), rawSize = cells[col + 2];
        if (!name && (rawSize === '' || rawSize == null)) continue;
        const size = Number(rawSize);
        if (!name || name.length > 150 || !Number.isInteger(size) || size < 1 || size > 10 || names.has(normalize_(name))) throw new Error('Invalid party at table ' + number);
        names.add(normalize_(name)); parties.push({ name: name, size: size, aliases: [] });
      }
      if (parties.reduce((sum, party) => sum + party.size, 0) !== 10) throw new Error('Table ' + number + ' must have exactly 10 guests');
      tables.push({ number: number, parties: parties });
    }
  }
  if (tables.length !== 20) throw new Error('Expected 20 tables');
  const aliasSheet = workbook.getSheetByName(ALIASES_TAB);
  if (aliasSheet && aliasSheet.getLastRow() > 1) {
    const aliases = aliasSheet.getRange(2, 1, Math.min(aliasSheet.getLastRow() - 1, 1000), 3).getDisplayValues();
    aliases.forEach(function (cells) {
      const alias = String(cells[0] || '').trim(), target = normalize_(cells[1]), table = String(cells[2] || '').trim();
      if (!alias || !target || alias.length > 150) return;
      const candidates = [];
      tables.forEach(t => t.parties.forEach(p => { if (normalize_(p.name) === target && (!table || t.number === Number(table))) candidates.push(p); }));
      // An alias for a split family must identify the table. Never guess a guest's seat.
      if (candidates.length === 1) candidates[0].aliases.push(alias);
    });
  }
  tables.sort((a, b) => a.number - b.number);
  return { schemaVersion: 1, checkedAt: new Date().toISOString(), source: 'live', tables: tables };
}

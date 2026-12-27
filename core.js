(function (root) {
  'use strict';
  const normalize = value => String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  function validate(payload) {
    if (!payload || payload.schemaVersion !== 1 || !Array.isArray(payload.tables) || !payload.tables.length || payload.tables.length > 100) throw new Error('Seating list unavailable');
    const numbers = new Set();
    const tables = payload.tables.map(table => {
      if (!Number.isInteger(table.number) || table.number < 1 || numbers.has(table.number) || !Array.isArray(table.parties) || !table.parties.length) throw new Error('Invalid table');
      numbers.add(table.number);
      const names = new Set();
      const parties = table.parties.map(party => {
        if (typeof party.name !== 'string' || !party.name.trim() || party.name.length > 150 || !Number.isInteger(party.size) || party.size < 1 || party.size > 10 || names.has(normalize(party.name))) throw new Error('Invalid booking');
        names.add(normalize(party.name));
        return { name: party.name.trim(), size: party.size, aliases: Array.isArray(party.aliases) ? party.aliases.filter(a => typeof a === 'string' && a.length < 150) : [] };
      });
      if (parties.reduce((n, p) => n + p.size, 0) !== 10) throw new Error('A table does not have 10 guests');
      return { number: table.number, parties };
    }).sort((a, b) => a.number - b.number);
    return { schemaVersion: 1, tables, checkedAt: typeof payload.checkedAt === 'string' ? payload.checkedAt : '', source: payload.source === 'live' ? 'live' : 'snapshot' };
  }
  function oneEdit(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (a.length >= b.length) i++;
      if (b.length >= a.length) j++;
    }
    return edits + Number(i < a.length || j < b.length) <= 1;
  }
  function search(data, query) {
    const q = normalize(query);
    if (q.length < 2) return [];
    const tokens = q.split(' ').filter(w => !['mr', 'mrs', 'pastor', 'pastors', 'and', 'family', 'the'].includes(w));
    if (!tokens.length) return [];
    const entries = data.tables.flatMap(t => t.parties.map(p => ({ ...p, table: t.number })));
    const matches = entries.map(p => {
      const variants = [p.name, ...p.aliases].map(normalize);
      const direct = variants.some(v => tokens.every(token => v.includes(token)));
      const possible = !direct && variants.some(v => tokens.every(token => v.includes(token) || (token.length >= 5 && v.split(' ').some(w => w.length >= 5 && oneEdit(token, w)))));
      return { ...p, possible, match: direct || possible };
    }).filter(p => p.match);
    return matches.sort((a, b) => Number(a.possible) - Number(b.possible) || a.table - b.table);
  }
  const api = { normalize, validate, search };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SeatingCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

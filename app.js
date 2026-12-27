(function () {
  'use strict';
  const core = window.SeatingCore;
  const config = window.SEATING_CONFIG || {};
  const $ = id => document.getElementById(id);
  const input = $('guest-name');
  let current, busy = false, live = false, sequence = 0, lastAttempt = 0;
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  function setStatus(text, connected) {
    $('sync-status').textContent = text;
    $('sync-status').className = connected ? 'sync-live' : '';
  }
  function renderChart() {
    $('chart').replaceChildren(); $('table-nav').replaceChildren();
    for (const table of current.tables) {
      const article = document.createElement('article'); article.className = 'table-card'; article.id = 'table-' + table.number;
      const h = document.createElement('h3'); h.textContent = 'Table ' + table.number; article.append(h);
      const ul = document.createElement('ul');
      for (const party of table.parties) { const li = document.createElement('li'); li.textContent = party.name; ul.append(li); }
      article.append(ul); $('chart').append(article);
      const a = document.createElement('a'); a.href = '#table-' + table.number; a.textContent = table.number; a.setAttribute('aria-label', 'Go to Table ' + table.number); $('table-nav').append(a);
    }
  }
  function showChart() { $('chart-section').hidden = false; $('browse').setAttribute('aria-expanded', 'true'); $('browse').textContent = 'Hide the seating chart ↑'; }
  function renderResults() {
    const results = $('results'); results.replaceChildren();
    if (!current || core.normalize(input.value).length < 2) return;
    const matches = core.search(current, input.value);
    const message = document.createElement('p'); message.className = 'result-message';
    if (!matches.length) { message.textContent = 'We couldn’t find that name. Try your family’s surname, or ask an usher to help you find your seat.'; results.append(message); return; }
    const duplicates = new Set(matches.map(p => core.normalize(p.name))).size < matches.length;
    if (duplicates) { message.classList.add('warning'); message.textContent = 'This family has seats at more than one table. Please ask an usher which group you’re in.'; results.append(message); }
    else if (matches.length > 1) { message.textContent = 'Select the booking that matches your name or family.'; results.append(message); }
    else if (matches[0].possible) { message.classList.add('warning'); message.textContent = 'Possible match — please confirm the name below, or ask an usher.'; results.append(message); }
    for (const match of matches.slice(0, 30)) {
      const article = document.createElement('article'); article.className = 'result-card';
      const detail = document.createElement('div'), heading = document.createElement('h2'), caption = document.createElement('p'), link = document.createElement('a');
      heading.textContent = match.name;
      caption.textContent = (match.possible ? 'Possible match · ' : '') + (match.size > 1 ? 'Family / party booking · ' + match.size + ' guests' : 'A seat saved for you');
      link.className = 'result-link'; link.href = '#table-' + match.table; link.textContent = 'See everyone at this table'; link.addEventListener('click', showChart);
      detail.append(heading, caption, link);
      const badge = document.createElement('div'); badge.className = 'table-badge'; badge.setAttribute('aria-label', 'Table ' + match.table);
      const label = document.createElement('span'); label.textContent = 'TABLE'; const number = document.createElement('strong'); number.textContent = match.table; badge.append(label, number);
      article.append(detail, badge); results.append(article);
    }
  }
  function accept(payload) {
    current = core.validate(payload); live = current.source === 'live'; renderChart(); renderResults();
    if (live) {
      const time = new Date(current.checkedAt);
      setStatus('Live seating list · checked ' + (Number.isNaN(+time) ? 'just now' : time.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })), true);
      try { localStorage.setItem('ts-seating-v1', JSON.stringify(current)); } catch (_) {}
    }
  }
  function loadLive(url) {
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)) return Promise.reject(new Error('Live connection not configured'));
    return new Promise((resolve, reject) => {
      const callback = 'weddingSeatingCallback_' + Date.now() + '_' + (++sequence);
      const script = document.createElement('script'); let timer;
      const cleanup = () => { clearTimeout(timer); script.remove(); window[callback] = () => {}; setTimeout(() => { delete window[callback]; }, 60000); };
      window[callback] = payload => { cleanup(); payload && payload.ok === true ? resolve(payload.data) : reject(new Error('Seating list not available')); };
      script.onerror = () => { cleanup(); reject(new Error('Unable to connect')); };
      timer = setTimeout(() => { cleanup(); reject(new Error('Connection timed out')); }, 15000);
      script.src = url + '?callback=' + callback + '&checked=' + Date.now(); document.head.append(script);
    });
  }
  async function refresh(manual = false) {
    if (busy) return;
    if (!config.sourceUrl) { setStatus('Saved seating copy · live updates not connected', false); return; }
    busy = true; lastAttempt = Date.now(); $('refresh').disabled = true;
    if (manual) setStatus('Checking the latest seating list…', false);
    try { accept(await loadLive(config.sourceUrl)); }
    catch (_) { live = false; setStatus(current ? 'Saved seating copy · unable to check updates. Please confirm with an usher.' : 'Unable to load seating. Please ask an usher.', false); }
    finally { busy = false; $('refresh').disabled = false; }
  }
  try {
    let saved; try { saved = JSON.parse(localStorage.getItem('ts-seating-v1') || 'null'); } catch (_) {}
    if (saved && (!window.SEATING_SNAPSHOT || saved.checkedAt > window.SEATING_SNAPSHOT.checkedAt)) { saved.source = 'snapshot'; accept(saved); }
    else accept(window.SEATING_SNAPSHOT);
    setStatus('Saved seating copy · checking for updates', false);
  } catch (_) { setStatus('Unable to load seating. Please ask an usher.', false); }
  $('search-form').addEventListener('submit', event => { event.preventDefault(); renderResults(); });
  let searchTimer; input.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(renderResults, 120); });
  $('refresh').addEventListener('click', () => refresh(true));
  $('browse').addEventListener('click', () => { if ($('chart-section').hidden) showChart(); else { $('chart-section').hidden = true; $('browse').setAttribute('aria-expanded', 'false'); $('browse').textContent = 'View the seating chart ↓'; } });
  $('print').addEventListener('click', () => { showChart(); window.print(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastAttempt > 15000) refresh(); });
  setInterval(() => { if (!document.hidden) refresh(); }, Math.max(30, Number(config.refreshSeconds) || 60) * 1000);
  refresh();
})();

(function () {
  'use strict';
  const core = window.SeatingCore;
  const $ = id => document.getElementById(id);
  const input = $('guest-name');
  let current;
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
  try {
    current = core.validate(window.SEATING_SNAPSHOT);
    renderChart();
  } catch (_) {
    const error = document.createElement('p'); error.className = 'result-message';
    error.textContent = 'Unable to load seating. Please ask an usher for your table.';
    $('results').append(error); input.disabled = true;
  }
  $('search-form').addEventListener('submit', event => { event.preventDefault(); renderResults(); });
  let searchTimer; input.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(renderResults, 120); });
  $('browse').addEventListener('click', () => { if ($('chart-section').hidden) showChart(); else { $('chart-section').hidden = true; $('browse').setAttribute('aria-expanded', 'false'); $('browse').textContent = 'View the seating chart ↓'; } });
  $('print').addEventListener('click', () => { showChart(); window.print(); });
})();

(() => {
  const tabs = [...document.querySelectorAll('.event-tabs [role="tab"]')];
  function renderTab() {
    const program = location.hash === '#program' || (!location.hash && location.pathname.includes('/tolulope-and-samuel/'));
    tabs.forEach((tab, index) => {
      const active = index === (program ? 0 : 1);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    });
    if (/^#table-\d+$/.test(location.hash)) {
      if (document.getElementById('chart-section').hidden) document.getElementById('browse').click();
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
  }
  function selectTab(index) {
    location.hash = index ? '#seating' : '#program';
    renderTab();
    tabs[index].focus({preventScroll:true});
  }
  tabs.forEach((tab,index) => {
    tab.addEventListener('click', () => selectTab(index));
    tab.addEventListener('keydown', event => {
      const target = {ArrowLeft:1-index, ArrowRight:1-index, Home:0, End:1}[event.key];
      if (typeof target !== 'number') return;
      event.preventDefault();
      selectTab(target);
    });
  });
  document.querySelector('.seat-link').addEventListener('click', event => {
    event.preventDefault();
    selectTab(1);
    document.getElementById('guest-name').focus();
  });
  window.addEventListener('hashchange', renderTab);
  renderTab();
})();

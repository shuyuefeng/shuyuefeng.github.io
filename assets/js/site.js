(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const theme = $('#theme');
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  let autoTheme = !root.dataset.theme;
  function setTheme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    theme.setAttribute("aria-pressed",String(dark));
    theme.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    theme.title = theme.getAttribute('aria-label');
  }
  setTheme(autoTheme ? systemTheme.matches : root.dataset.theme === 'dark');
  systemTheme.addEventListener?.('change', event => { if (autoTheme) setTheme(event.matches); });
  theme.addEventListener('click', () => {
    autoTheme = false;
    setTheme(root.dataset.theme !== 'dark');
    try { localStorage.setItem('sf-theme',root.dataset.theme); } catch {}
  });

  const section = $('#publications');
  const highlights = $('#highlights');
  const results = $('#results');
  const selected = $('#selected');
  const all = $('#all');
  const more = $('#view-all');
  const find = $('#find');
  const filters = $('#filters');
  const query = $('#query');
  const year = $('#year');

  // Keep one copy of every paper and citation, in the correct reading and tab order.
  const groups = Array.from(section.querySelectorAll('.publication-group'), node => ({
    node,
    list: node.querySelector('ol'),
    rows: Array.from(node.querySelectorAll('li[data-year]')),
    total: node.querySelector('.group-total'),
    jump: node.querySelector('.jump')
  }));
  const papers = groups.flatMap(group => group.rows);
  const featured = papers.filter(paper => paper.classList.contains('selected'))
    .sort((a,b) => Number(a.dataset.order) - Number(b.dataset.order));
  const text = new Map(papers.map(paper => [paper, [
    paper.querySelector('.title').textContent, paper.querySelector('.author').textContent,
    paper.querySelector('.periodical').textContent, paper.querySelector('template').content.textContent
  ].join(' ').toLowerCase()]));
  const years = [...new Set(papers.map(p => p.dataset.year))].sort().reverse();
  years.forEach(y => year.add(new Option(y,y)));
  let full;
  let beforeSearch = false;

  function render(showAll) {
    if (full !== showAll) {
      full = showAll;
      if (full) {
        for (const group of groups) group.list.replaceChildren(...group.rows);
      } else {
        highlights.replaceChildren(...featured);
      }
      for (const p of featured) p.querySelector('.title').setAttribute('aria-level',full ? '4' : '3');
    }
    highlights.hidden = full;
    const words = query.value.toLowerCase().trim().split(/\s+/);
    let count = 0;
    for (const group of groups) {
      let hits = 0;
      for (const row of group.rows) {
        const include = full
          ? (!year.value || row.dataset.year === year.value) && words.every(word => text.get(row).includes(word))
          : row.parentNode === highlights;
        row.hidden = !include;
        if (include) hits++;
      }
      group.node.hidden = !full || !hits;
      group.total.textContent = String(hits);
      count += hits;
    }
    for (const group of groups) group.jump.hidden = $(group.jump.hash).hidden;
    section.classList.toggle('full',full);
    selected.setAttribute('aria-pressed',String(!full));
    all.setAttribute('aria-pressed',String(full));
    find.setAttribute('aria-expanded',String(!filters.hidden));
    more.hidden = full;
    results.classList.toggle('visually-hidden',filters.hidden || !!count);
    results.textContent = count === 0 ? 'No matches. Try another keyword or year.' :
      count + (full ? '' : ' selected') + (count === 1 ? ' publication' : ' publications');
  }
  function showList(showAll) {
    filters.hidden = true;
    year.value = '';
    query.value = '';
    render(showAll);
  }
  function switchView(showAll) {
    const alignTop = section.getBoundingClientRect().top < -5;
    showList(showAll);
    if (alignTop) section.scrollIntoView({block:'start'});
  }
  selected.addEventListener('click',() => switchView(false));
  all.addEventListener('click',() => switchView(true));
  more.addEventListener('click',() => {
    showList(true);
    all.focus({preventScroll:true});
    section.scrollIntoView({block:'start'});
  });
  function closeSearch() {
    showList(beforeSearch);
    find.focus({preventScroll:true});
  }
  find.addEventListener('click',() => {
    if (!filters.hidden) return closeSearch();
    beforeSearch = full;
    filters.hidden = false;
    render(true);
    query.focus({preventScroll:true});
    filters.scrollIntoView({block:'nearest'});
  });
  $('#close-search').addEventListener('click',closeSearch);
  filters.addEventListener('keydown',e => {
    if (e.key === 'Escape') { e.preventDefault();closeSearch(); }
  });
  query.addEventListener('input',() => render(true));
  year.addEventListener('change',() => render(true));

  const dialog = $('#citation');
  const output = $('#bib-entry');
  const save = $('#save');
  const copyStatus = $('#copy-status');
  $('#papers').addEventListener('click',event => {
    const button = event.target.closest('.cite');
    if (!button) return;
    const paper = button.closest('li');
    output.textContent = paper.querySelector('template').content.textContent;
    copyStatus.textContent = '';
    save.href = 'data:application/x-bibtex;charset=utf-8,' + encodeURIComponent(output.textContent+'\n');
    save.download = paper.id + '.bib';
    dialog.showModal();
    output.scrollTop = 0;
  });
  $('#close-dialog').addEventListener('click',() => dialog.close());
  dialog.addEventListener('click',e => {
    const rect = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < rect.left || e.clientX > rect.right ||
      e.clientY < rect.top || e.clientY > rect.bottom)) dialog.close();
  });
  $('#copy').addEventListener('click',async () => {
    try {
      await navigator.clipboard.writeText(output.textContent);
      copyStatus.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(output);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = 'Citation selected. Use your device’s Copy command.';
    }
  });


  function followLink() {
    const id = location.hash.slice(1);
    const item = papers.find(p => p.id === id) || groups.find(g => g.node.id === id)?.node;
    if (!item) return;
    if (item.hidden) showList(true);
    item.scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange',followLink);
  root.classList.add('js');
  showList(false);
  followLink();
})();

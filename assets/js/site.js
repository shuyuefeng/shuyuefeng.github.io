(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const language = $('#language');
  let chinese = false;
  const localize = (en, zh) => chinese ? zh : en;
  const theme = $('#theme');
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  let autoTheme = !root.dataset.theme;
  function setTheme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    theme.setAttribute("aria-pressed",String(dark));
    theme.setAttribute('aria-label', dark
      ? localize('Switch to light theme', '切换至浅色模式')
      : localize('Switch to dark theme', '切换至深色模式'));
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
  // Search both versions regardless of which language is currently visible.
  const text = new Map(papers.map(paper => [paper, [
    paper.querySelector('.title').textContent, paper.querySelector('.author').textContent, '冯书阅',
    paper.querySelector('.periodical').textContent, paper.querySelector('template').content.textContent,
    ...Array.from(paper.querySelectorAll('.title [data-zh], .periodical [data-zh]'), el => el.dataset.zh)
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
    results.textContent = count === 0
      ? localize('No matches. Try another keyword or year.', '没有匹配的成果，请尝试其他关键词或年份。')
      : localize(count + (full ? '' : ' selected') + (count === 1 ? ' publication' : ' publications'),
          '共 ' + count + ' 项' + (full ? '' : '精选') + '成果');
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
      copyStatus.textContent = localize('Copied', '已复制');
    } catch {
      const range = document.createRange();
      range.selectNodeContents(output);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = localize('Citation selected. Use your device’s Copy command.', '已选中引用，请使用设备的复制功能。');
    }
  });


  // Keep the original text and attributes for switching back without a reload.
  const labels = Array.from(document.querySelectorAll('[data-zh]'), el => ({
    el, en: el.textContent, zh: el.dataset.zh
  }));
  const attributes = ['aria-label', 'alt', 'title', 'placeholder', 'content'].flatMap(name =>
    Array.from(document.querySelectorAll('[data-zh-' + name + ']'), el => ({
      el, name, en: el.getAttribute(name), zh: el.getAttribute('data-zh-' + name)
    }))
  );
  const englishProfile = Array.from(document.querySelectorAll('.intro h1, .intro > p'));
  const chineseProfile = Array.from($('#profile-zh').content.children);

  function setLanguage(lang) {
    const nextChinese = lang === 'zh';
    if (nextChinese === chinese) return;
    chinese = nextChinese;
    root.lang = localize('en-US', 'zh-CN');
    language.textContent = localize('中文', 'EN');
    language.lang = localize('zh-CN', 'en');
    language.title = localize('切换至中文', 'Switch to English');
    language.setAttribute('aria-label', language.title);
    englishProfile.forEach((en, i) => {
      const zh = chineseProfile[i];
      if (chinese) en.replaceWith(zh);
      else zh.replaceWith(en);
    });
    for (const {el, en, zh} of labels) {
      el.textContent = localize(en, zh);
      if (el.matches('.title a')) {
        if (chinese) el.title = en;
        else el.removeAttribute('title');
        const cite = el.closest('.pub-copy').querySelector('.cite');
        cite.setAttribute('aria-label', localize('BibTeX for ' + en, '《' + zh + '》的 BibTeX 引用'));
      }
    }
    for (const {el, name, en, zh} of attributes) el.setAttribute(name, localize(en, zh));
    setTheme(root.dataset.theme === 'dark');
  }
  function preferredLanguage() {
    const lang = new URLSearchParams(location.search).get('lang');
    if (lang === 'en' || lang === 'zh') return lang;
    try { return localStorage.getItem('sf-language'); } catch { return 'en'; }
  }
  language.addEventListener('click', () => {
    const next = chinese ? 'en' : 'zh';
    setLanguage(next);
    render(full);
    try { localStorage.setItem('sf-language', next); } catch {}
    if (location.protocol === 'https:' || location.protocol === 'http:') {
      const url = new URL(location.href);
      url.searchParams.set('lang', next);
      history.replaceState(history.state, '', url);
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
  setLanguage(preferredLanguage());
  root.classList.add('js');
  showList(false);
  followLink();
})();

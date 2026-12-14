"""Refresh the publication section of index.html. No external dependencies."""
from html import escape
from pathlib import Path
import json, re

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'tools/publications.json'
PAGE = ROOT / 'index.html'

# CCF 7th edition (2026), Human-Computer Interaction and Pervasive Computing.
# Only full conference papers are eligible. Match the exact venue, never a prefix.
CCF_LIST = 'https://www.ccf.org.cn/Academic_Evaluation/By_category/'
CCF_CONFERENCES = {'CHI': 'A', 'UIST': 'A', 'IDC': 'C'}
FORMATS_ZH = {
    'Journal': '期刊论文', 'Paper': '会议论文', 'Preprint': '预印本',
    'Poster': '海报', 'Workshop': '研讨会', 'Demo': '演示',
}
LINKS_ZH = {
    'Paper': '论文', 'Program': '会议日程', 'Conference': '会议',
    'Project': '项目', 'Video': '视频',
}


def bibtex(p):
    kind = {'Preprint': 'misc', 'Journal': 'article'}.get(p['type'], 'inproceedings')
    family = p['authors'][0].split()[-1].lower()
    key = f"{family}{p['year']}{p['id'].replace('-', '')}"
    fields = {'author': ' and '.join(p['authors']), 'title': '{'+p['title']+'}'}
    if kind == 'misc':
        fields.update(archivePrefix='arXiv', eprint=p['arxiv'].split('/')[-1])
    else:
        fields['journal' if kind == 'article' else 'booktitle'] = p['booktitle']
    for k in ('year', 'pages', 'number', 'doi', 'url'):
        if p.get(k): fields[k] = p[k]
    body = ',\n'.join('  %s = {%s}' % (k, str(v).replace('&', r'\&').replace('%',r'\%')) for k,v in fields.items())
    return '@%s{%s,\n%s\n}' % (kind, key, body)


def row(p, order):
    pid, url, title = p['id'], escape(p['url']), escape(p['title'])
    authors = ', '.join('<strong>Shuyue Feng</strong>' if a == 'Shuyue Feng' else escape(a)
                        for a in p['authors'])
    photo = ''
    if p.get('image'):
        path = 'assets/img/' + p['image']
        assert (ROOT / path).is_file()
        img = (f'<img class="teaser" src="./{path}" alt="{escape(p["alt"])}" '
               f'data-zh-alt="{escape(p["alt_zh"])}" loading="lazy">')
        if pid in ('segrender','sketch2topo'):
            img = f'<span>{img}</span><span><img class="teaser" src="./{path}" alt="" loading="lazy"></span>'
        photo = f'<a class="art art-{pid}" href="{url}" tabindex="-1" target="_blank" rel="noopener">{img}</a>'
    award = (f'<span class="award" data-zh="{escape(p["award_zh"])}">{escape(p["award"])}</span>'
             if p.get('award') else '')
    kind = p['type']
    venue = escape(p['venue'])
    badge = ''
    if kind == 'Paper' and venue in CCF_CONFERENCES:
        rank = CCF_CONFERENCES[venue]
        badge = (f' <a class="ccf" href="{CCF_LIST}" target="_blank" rel="noopener" '
                 f'title="China Computer Federation · Class {rank} conference (7th edition)" '
                 f'data-zh-title="中国计算机学会推荐 {rank} 类国际学术会议（第七版）">CCF-{rank}</a>')
    label = {'anchoring': 'OpenReview', 'boundary-aware': 'Program'}.get(pid)
    if not label:
        label = 'arXiv' if kind == 'Preprint' else ('Paper' if kind in ('Paper', 'Journal') else 'DOI')
    links = []
    for name, text in [('url',label), ('pdf','PDF'), ('event','Conference'), ('project','Project'), ('video','Video')]:
        if p.get(name):
            zh = f' data-zh="{LINKS_ZH[text]}"' if text in LINKS_ZH else ''
            links.append(f'<a href="{escape(p[name])}" target="_blank" rel="noopener"{zh}>{text}</a>')
    links.append(f'<button type="button" class="cite js-only" aria-haspopup="dialog" aria-label="BibTeX for {title}">BibTeX</button>')
    return f'''              <li id="{pid}" data-year="{p['year']}" data-type="{kind}" data-order="{order}" class="{'selected' if photo else 'additional'}">
                <article class="pub-row">
                  <div class="pub-copy">
                    <div class="periodical"><span class="venue">{venue} {p['year']}</span>{badge} <span class="format" data-zh="{FORMATS_ZH[kind]}">{kind}</span>{award}</div>
                    <h4 class="title"><a href="{url}" target="_blank" rel="noopener" data-zh="{escape(p['title_zh'])}">{title}</a></h4>
                    <p class="author">{authors}</p>
                    <div class="links">{' '.join(links)}</div>
                    <template>{escape(bibtex(p))}</template>
                  </div>
                  {photo}
                </article>
              </li>'''


GROUPS = [
    ('research-papers', 'Papers', '论文', {'Journal', 'Paper', 'Preprint'}),
    ('other-publications', 'Posters, Workshops &amp; Demos', '海报、研讨会与演示', {'Poster','Workshop','Demo'}),
]


def grouped(papers):
    """Emit the two full lists in static HTML. JS moves featured entries into Selected."""
    groups, seen = [], set()
    for group_id, title, title_zh, types in GROUPS:
        entries = [(index,p) for index,p in enumerate(papers) if p['type'] in types]
        entries.sort(key=lambda pair: (-pair[1]['year'], pair[1]['type']=='Preprint'))
        if not entries:
            raise ValueError(f'No entries for {group_id}')
        for index, p in entries:
            assert index not in seen
            seen.add(index)
        body = '\n'.join(row(p, index) for index, p in entries)
        first = group_id == 'research-papers'
        target, label, label_zh, _ = GROUPS[1 if first else 0]
        link = (f'<a class="jump" href="#{target}"><span data-zh="{label_zh}">{label}</span> '
                f'<span aria-hidden="true">{"↓" if first else "↑"}</span></a>')
        groups.append(f'''          <section id="{group_id}" class="publication-group" aria-labelledby="{group_id}-label">
            <div class="group-heading">
              <h3 id="{group_id}-label"><span data-zh="{title_zh}">{title}</span> <span class="group-total">{len(entries)}</span></h3>
              {link}
            </div>
            <ol class="bibliography">
{body}
            </ol>
          </section>''')
    assert len(seen) == len(papers), 'Please assign all publication types to a group'
    return '\n'.join(groups)


def main():
    papers = json.loads(DATA.read_text(encoding='utf-8'))
    assert len({p['id'] for p in papers}) == len(papers)
    assert len({p['url'] for p in papers}) == len(papers)
    for p in papers:
        assert re.fullmatch(r'[a-z0-9-]+',p['id']) and 'Shuyue Feng' in p['authors']
        for key in ['url','event','video','project','pdf','arxiv']:
            if p.get(key): assert p[key].startswith('https://')
    start, finish = '<!-- start publications -->', '<!-- end publications -->'
    source = PAGE.read_text(encoding='utf-8')
    assert source.count(start) == source.count(finish) == 1
    head = source.split(start)[0]
    tail = source.split(finish)[1]
    page = head + start + '\n' + grouped(papers) + '\n          ' + finish + tail
    page = re.sub(r'(<span class="count">)\d+(</span>)',lambda m: m[1]+str(len(papers))+m[2],page)
    PAGE.write_text(page,encoding='utf-8')
    (ROOT/'publications.bib').write_text('\n\n'.join(bibtex(p) for p in papers)+'\n',encoding='utf-8')
    print('Built', len(papers), 'entries,', sum('image' in p for p in papers), 'selected.')


if __name__ == '__main__': main()

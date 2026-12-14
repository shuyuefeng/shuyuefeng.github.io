"""Refresh the publication section of index.html. No external dependencies."""
from html import escape
from pathlib import Path
import json, re

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'tools/publications.json'
PAGE = ROOT / 'index.html'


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
        img = f'<img class="teaser" src="./{path}" alt="{escape(p["alt"])}" loading="lazy">'
        if pid in ('segrender','sketch2topo'):
            img = f'<span>{img}</span><span><img class="teaser" src="./{path}" alt="" loading="lazy"></span>'
        photo = f'<a class="art art-{pid}" href="{url}" tabindex="-1" target="_blank" rel="noopener">{img}</a>'
    award = f'<span class="award">{escape(p["award"])}</span>' if p.get('award') else ''
    kind = p['type']
    venue = escape(p['venue'])
    label = {'anchoring': 'OpenReview', 'boundary-aware': 'Program'}.get(pid)
    if not label:
        label = 'arXiv' if kind == 'Preprint' else ('Paper' if kind in ('Paper', 'Journal') else 'DOI')
    links = []
    for name, text in [('url',label), ('pdf','PDF'), ('event','Conference'), ('project','Project'), ('video','Video')]:
        if p.get(name):
            links.append(f'<a href="{escape(p[name])}" target="_blank" rel="noopener">{text}</a>')
    links.append(f'<button type="button" class="cite js-only" aria-haspopup="dialog" aria-label="BibTeX for {title}">BibTeX</button>')
    return f'''              <li id="{pid}" data-year="{p['year']}" data-type="{kind}" data-order="{order}" class="{'selected' if photo else 'additional'}">
                <article class="pub-row">
                  <div class="pub-copy">
                    <div class="periodical"><span class="venue">{venue} {p['year']}</span> <span class="format">{kind}</span>{award}</div>
                    <h4 class="title"><a href="{url}" target="_blank" rel="noopener">{title}</a></h4>
                    <p class="author">{authors}</p>
                    <div class="links">{' '.join(links)}</div>
                    <template>{escape(bibtex(p))}</template>
                  </div>
                  {photo}
                </article>
              </li>'''


GROUPS = [
    ('research-papers', 'Papers', {'Journal', 'Paper', 'Preprint'}),
    ('other-publications', 'Posters, Workshops &amp; Demos', {'Poster','Workshop','Demo'}),
]


def grouped(papers):
    """Emit the two full lists in static HTML. JS moves featured entries into Selected."""
    groups, seen = [], set()
    for group_id, title, types in GROUPS:
        entries = [(index,p) for index,p in enumerate(papers) if p['type'] in types]
        entries.sort(key=lambda pair: (-pair[1]['year'], pair[1]['type']=='Preprint'))
        if not entries:
            raise ValueError(f'No entries for {group_id}')
        for index, p in entries:
            assert index not in seen
            seen.add(index)
        body = '\n'.join(row(p, index) for index, p in entries)
        if group_id == 'research-papers':
            link = '<a class="jump" href="#other-publications">Posters, Workshops &amp; Demos <span aria-hidden="true">↓</span></a>'
        else:
            link = '<a class="jump" href="#research-papers">Papers <span aria-hidden="true">↑</span></a>'
        groups.append(f'''          <section id="{group_id}" class="publication-group" aria-labelledby="{group_id}-label">
            <div class="group-heading">
              <h3 id="{group_id}-label">{title} <span class="group-total">{len(entries)}</span></h3>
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

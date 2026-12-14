# Shuyue Feng

A static academic homepage for GitHub Pages. Open `index.html` directly. All fonts, images, styles, scripts and citations are local. The site does not use a tracking service, API keys or a build service.

## Editing

- Edit the English introduction and the corresponding `#profile-zh` template in `index.html`. Translatable labels use `data-zh`, and attributes such as image descriptions use `data-zh-alt`. Visitors can share `?lang=zh` or `?lang=en`. Otherwise the page uses the visitor’s saved choice, defaulting to English.
- Add or update records in `tools/publications.json`. Selected work follows the file order. All sorts records by descending year within each group. Papers includes conference papers, journal articles and explicitly labeled preprints. Posters, Workshops & Demos includes all three of those publication types. Add an `image` filename from `assets/img/` and an `alt` description to feature a record. Use a unique lowercase `id` for permanent links such as `#mechcircuit`.
- Use `title_zh` for the translated title and `alt_zh` or `award_zh` alongside any image descriptions or awards. Keep the published title and author list in their original form for BibTeX. Both titles are searchable.
- Conference labels follow the [7th edition of the CCF directory](https://www.ccf.org.cn/Academic_Evaluation/By_category/) (2026). Only full conference papers qualify. The generator matches the exact venue for records of type `Paper` against `CCF_CONFERENCES` in `tools/build.py`. Check the official list before adding another venue.
- After changing the data, run `python3 tools/build.py` from this directory. Python 3.9 or later is sufficient. The script refreshes the publication list, totals and `publications.bib`. Include the generated files when committing changes.
- For GitHub Pages, the publishing source is the repository root. This folder contains a complete static site, including `.nojekyll`.

## Credits

Adapted from the [static HTML edition of Minimal Light](https://github.com/yaoyao-liu/minimal-light/tree/3786d5d480d2cfb1e384ae83bf43752998d78f80/html_source_file) by Yaoyao Liu. Its [CC0 dedication](tools/minimal-light-LICENSE) applies to the upstream template. The design, navigation, content and publication tools have been customized. [Inter](assets/fonts/Inter-OFL.txt) and [Newsreader](assets/fonts/Newsreader-OFL.txt) are distributed under the SIL Open Font License.

The portrait and research images belong to the respective authors and project teams. Research figures include [Sketch2Topo](https://arxiv.org/abs/2603.18960), [Xstrings](https://hcie.csail.mit.edu/research/xstrings/xstrings.html), [TactStyle](https://hcie.csail.mit.edu/research/tactstyle/tactstyle.html), [SegRender](https://doi.org/10.1145/3829333.3847878), [printed origami interfaces](https://doi.org/10.1145/3613905.3651022) and [MechCircuit](https://doi.org/10.1145/3544548.3581002). The shape matching illustration is a new schematic of the [anchoring study](https://arxiv.org/abs/2612.16273).

## Records

Affiliation and academic records can be cross-checked with the [Kawahara Laboratory](https://www.akg.t.u-tokyo.ac.jp/member), its [publication list](https://www.akg.t.u-tokyo.ac.jp/publications-2026), the [SIGGRAPH Asia presenter page](https://sa2026.conference-schedule.org/presenter/?uid=527814), [DBLP](https://dblp.org/pid/344/8931.html) and the individual records linked in the bibliography. The list is maintained manually. Papers and their separately published demonstrations have distinct entries.

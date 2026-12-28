// Slide deck renderer: each slide is HTML with a figure drawn by the shared Board() from the fixtures; the figure
// request is resolved by the same resolveBoard() the films use, so every record on a slide comes from domain.js.
import {prepareFixtures, check, sceneLayout} from './domain.js';
import {Board, escapeText as E} from './board.js';
import {resolveBoard} from './timeline.js';
import {PSEUDO} from './pseudo.js';
import {TEXT} from './content.js';

let figN = 0;
/** spec.at = [a, b, op] picks the trace step where pair a–b reaches op (pair | ytest | skip | gap | violation | allowed). */
function resolveSpec(fixtures, spec) {
  if (!spec.at) return spec;
  const [a, b, op] = spec.at;
  const tr = check(sceneLayout(fixtures[spec.scene])).trace;
  const k = tr.findIndex(x => x.a === a && x.b === b && x.op === op && (!spec.rule || x.rule === spec.rule));
  return {...spec, step: k < 0 ? undefined : k};
}
export function slideFigure(fixtures, spec, lang) {
  return Board(resolveBoard(fixtures, resolveSpec(fixtures, spec)), {width: 680, height: 560, lang, compact: false, font: 18, id: `slide-fig-${spec.scene}-${++figN}`});
}

function codeBlock(kind, lang) {
  if (kind === 'complexity') { const T = TEXT[lang]; return `<table class="s-table"><thead><tr>${T.complexityHead.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${T.complexityRows.slice(0, 4).map(r => `<tr>${r.map(c => `<td>${E(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }
  return `<pre class="s-code">${E(PSEUDO[lang].map((l, i) => `${String(i + 1).padStart(2)}  ${l}`).join('\n'))}</pre>`;
}

export function renderDeck(root, {fixtures, slides, lang}) {
  const n = slides.length;
  root.innerHTML = slides.map((s, i) => {
    const t = s[lang];
    const fig = s.fig ? `<div class="s-fig">${slideFigure(fixtures, s.fig, lang)}</div>` : s.code ? codeBlock(s.code, lang) : '';
    return `<section class="slide ${i === 0 ? 'title-slide' : ''}" data-i="${i + 1}"><h1>${E(t.title)}</h1><div class="s-body"><ul>${t.bullets.map(b => `<li>${E(b)}</li>`).join('')}</ul>${fig}</div>
      <footer><span>DRC Lesson 04 · ${lang === 'zh' ? '间距检查' : 'Spacing check'}</span><span class="pn">p${i + 1}/${n}</span></footer></section>`;
  }).join('');
}

export async function boot() {
  const lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'zh';
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  const [fx, deck] = await Promise.all([fetch('data/fixtures.json').then(r => r.json()), fetch('data/slides.json').then(r => r.json())]);
  renderDeck(document.getElementById('deck'), {fixtures: prepareFixtures(fx), slides: deck.slides, lang});
  await document.fonts.ready;
  window.deck = deck; window.slidesReady = true;
}

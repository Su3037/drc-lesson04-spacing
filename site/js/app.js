// Page bootstrap: view (auto / mobile / desktop / phone bench), language, sections, live lesson figures and tables,
// lab, film player, challenges, quiz, slides, QR cards, Python practice with a result picture.
// Every number on the page is computed by domain.js at load time.
import {prepareFixtures, check, sceneLayout, validateLayout, horizGap, yOverlap, euclidGap, overlapDiagnostics, legacyPythonGap, diffViolations, fmtRect} from './domain.js';
import {Board, sceneBoard, escapeText as E, ROLE_COLOR, legendHtml, layerColor} from './board.js';
import {TEXT, REPO, SOURCE_URL} from './content.js';
import {PSEUDO, PSEUDO_NOTES} from './pseudo.js';
import {createLab, errText, LAB_TEXT, LAB_SCENES} from './lab.js';
import {CHALLENGES, grade, C8_CANDIDATES, C3_BUGGY} from './grade.js';
import {decodeState, MAX_STATE_CHARS, benchUrl, shareBase} from './qrstate.js';
import {labHandoff} from './timeline.js';
import {howtoHtml, createHostPanel, createPhoneSync} from './sync/sync-ui.js';
import {roomFromHash} from './sync/sync.js';

const params = new URLSearchParams(location.search);
const lang = params.get('lang') === 'en' ? 'en' : 'zh';
const T = TEXT[lang];
const zh = lang === 'zh';
document.documentElement.lang = T.lang;
document.title = `${T.title} · DRC Lesson 04`;

async function data(path) { const r = await fetch(path); if (!r.ok) throw new Error(`${path} (HTTP ${r.status})`); return r.json(); }
const KEY = 'drc04';
const store = {
  get(k, d = {}) { try { return JSON.parse(localStorage.getItem(`${KEY}-${k}`) || 'null') ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`${KEY}-${k}`, JSON.stringify(v)); } catch { /* storage unavailable: state is per page view */ } },
};
const links = html => html.replace('href="REPO"', `href="${REPO}"`).replace('href="SOURCE_URL"', `href="${SOURCE_URL}"`);
const LT = LAB_TEXT[lang];

// ---------- view: an explicit ?view= wins over the stored preference; auto follows the viewport width ----------
const VIEWS = ['auto', 'mobile', 'desktop'];
const qView = params.get('view');
const bench = qView === 'lab';
let viewPref = VIEWS.includes(qView) ? qView : (VIEWS.includes(store.get('view', 'auto')) ? store.get('view', 'auto') : 'auto');
const narrowMq = matchMedia('(max-width: 760px)');
function applyView() {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="viewport"]');
  // Desktop on a phone: lay out at desktop width (the page can be zoomed), instead of squeezing the desktop grid.
  meta?.setAttribute('content', viewPref === 'desktop' && narrowMq.matches && !bench ? 'width=1180' : 'width=device-width, initial-scale=1, viewport-fit=cover');
  const mobile = bench || viewPref === 'mobile' || (viewPref === 'auto' && narrowMq.matches);
  root.classList.toggle('m', mobile);
  root.classList.toggle('m-forced', mobile && !narrowMq.matches);
  root.classList.toggle('bench', bench);
  root.dataset.view = bench ? 'lab' : viewPref;
}
applyView();
narrowMq.addEventListener?.('change', applyView);
function setView(v) {
  viewPref = v; store.set('view', v);
  const u = new URL(location.href);
  if (v === 'auto') u.searchParams.delete('view'); else u.searchParams.set('view', v);
  history.replaceState(history.state, '', u);
  applyView();
  document.querySelectorAll('[data-view-opt]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.viewOpt === v)));
}
const viewControl = () => `<div class="view-switch" role="group" aria-label="${E(T.view.label)}">${VIEWS.map(v => `<button type="button" data-view-opt="${v}" aria-pressed="${v === viewPref}">${E(T.view[v])}</button>`).join('')}</div>`;
const langHref = to => { const u = new URL(location.href); u.searchParams.set('lang', to); return `${u.search}`; };

// ---------- lesson figures ----------
let figN = 0;
const FIG = {width: 520, height: 340, lang, compact: true};
const X = sc => check(sceneLayout(sc), {trace: false});
const table = (head, rows, cls = 'contrib') => `<div class="table-wrap"><table class="${cls}"><thead><tr>${head.map(h => `<th scope="col">${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function fig(F, kind) {
  const id = `fig-${kind}-${++figN}`;
  if (kind === 'hand') return sceneBoard(F.hand, {...FIG, id});
  if (kind === 'rule') return Board({scene: F.tiny, layer: 'M1', violations: X(F.tiny).violations}, {...FIG, id});
  if (kind === 'yband') return Board({scene: F.ytouch, pair: {a: 'A', b: 'B', rule: 'S.M1', limit: 2, phase: 'ytest'}}, {...FIG, id});
  if (kind === 'gap') return Board({scene: F.hand, pair: {a: 'A', b: 'B', rule: 'S.M1', limit: 2, phase: 'gap'}}, {...FIG, id});
  if (kind === 'record') return Board({scene: F.hand, pair: {a: 'A', b: 'B', rule: 'S.M1', limit: 2, phase: 'verdict'}, violations: X(F.hand).violations}, {...FIG, id});
  return sceneBoard(F[kind], {...FIG, id});
}
const verdictCell = v => `<span class="${v === 'violation' ? 'badc' : v === 'allowed' ? 'okc' : 'muted'}">${v === 'violation' ? '✗ ' : v === 'allowed' ? '✓ ' : '— '}${E(T.th[v === 'violation' ? 'viol' : v])}</span>`;
function pairTable(sc) {
  const r = check(sceneLayout(sc));
  const byId = Object.fromEntries(sc.shapes.map(s => [s.id, s]));
  const rows = r.pairs.map(p => {
    const a = byId[p.a], b = byId[p.b];
    const formula = p.gap === null ? '—' : p.branch === 'aLeft' ? `${b.x0} − ${a.x1} = ${p.gap}` : p.branch === 'bLeft' ? `${a.x0} − ${b.x1} = ${p.gap}` : `0`;
    return [`<code>${E(p.rule)}</code>`, `<b>${E(p.a)}–${E(p.b)}</b>`, `<code>[${p.ay.join(', ')}] · [${p.by.join(', ')}]</code>`, p.yOverlap ? E(T.th.yes) : `<span class="muted">${E(T.th.no)}</span>`, p.branch ? E(T.branchName[p.branch]) : '—', `<code>${E(formula)}</code>${p.gap === null ? '' : ` <span class="muted">${p.verdict === 'violation' ? '<' : '≥'} ${p.limit}</span>`}`, verdictCell(p.verdict)];
  });
  return table(T.pairHeadT, rows);
}
function recordsList(sc) {
  const r = X(sc);
  return r.violations.length ? `<pre class="code small">${E(JSON.stringify(r.violations, null, 0).replace(/},{/g, '},\n {'))}</pre>` : `<p class="okv">${E(LT.emptyV)}</p>`;
}
function deckTable(sc) {
  return table([T.th.rule, 'type', T.th.layer, T.th.limit], sc.deck.map(r => [`<code>${E(r.id)}</code>`, r.type === 'space' ? '<b>space</b>' : `<span class="muted">${E(r.type)}</span>`, E(r.layer ?? `${r.inner ?? ''} / ${r.outer ?? r.must ?? ''}`), r.type === 'space' ? `<b>${r.limit}</b>` : `<span class="muted">${E(r.limit ?? '—')}</span>`]));
}
function counterBody(F) {
  const figs = T.counterCases.map(([id, h, t]) => { const sc = F[id]; const r = X(sc); const p0 = r.pairs[0]; const view = p0 ? {scene: sc, pair: {a: p0.a, b: p0.b, rule: p0.rule, limit: p0.limit, phase: p0.verdict === 'skip' ? 'ytest' : 'verdict'}, violations: id === 'multi' ? r.violations : []} : {scene: sc}; return `<article class="def"><div class="fig">${Board(view, {...FIG, id: `fig-ctr-${id}`})}</div><h4>${E(h)}</h4><p>${E(t)}</p></article>`; }).join('');
  const rows = T.counterCases.map(([id, h]) => { const r = X(F[id]); return [E(h), r.pairs.filter(p => p.yOverlap).length, r.pairs.filter(p => !p.yOverlap).length, r.violations.length ? `<b class="badc">${r.violations.length}</b> <span class="small">${E(r.violations.map(v => `${v.rule_id} ${v.shapes.join('–')}`).join(', '))}</span>` : `<span class="okc">0</span>`]; });
  return `<p>${T.counterIntro}</p><div class="defs">${figs}</div>${table(T.counterHead, rows)}`;
}
function invalidBody(F) {
  const rows = F._malformed.map(m => {
    const v = validateLayout({units: 'DBU', shapes: m.shapes, deck: m.deck});
    const shown = m.code.startsWith('limit') ? m.deck : m.shapes;
    return [E(m.name[lang]), `<code>${E(JSON.stringify(shown))}</code>`, `<span class="badc">✗ ${E(v.errors.map(e => errText(LT, e)).join(' · '))}</span>`];
  });
  return `<p>${T.invalidIntro}</p>${table(T.invalidHead, rows)}`;
}
function overlapBody(F) {
  const P = arr => arr.map(p => `<p>${p}</p>`).join('');
  const rows = ['overlap', 'overlap0'].map(id => { const sc = F[id], r = X(sc), d = overlapDiagnostics(sc.shapes); return [E(sc.title[lang]), `<code>${E(sc.deck[0].id)}</code> ${E(T.th.limit)} ${sc.deck[0].limit}`, r.pairs[0].gap, r.violations.length ? `<b class="badc">${r.violations.length}</b>` : '<span class="okc">0</span>', d.length ? `<span class="badc">${E(d.map(x => `${x.layer}: ${x.shapes.join('–')}`).join(', '))}</span>` : '—']; });
  return `${P(T.overlapText)}<div class="fig-row"><div class="fig">${Board({scene: F.overlap0, showOverlap: true, pair: {a: 'A', b: 'B', rule: 'S0.M1', limit: 0, phase: 'verdict'}}, {...FIG, id: 'fig-overlap0'})}</div>${table(T.overlapHead, rows)}</div>`;
}
function euclidBody(F) {
  const rows = ['hand', 'diagonal', 'vertical', 'ytouch'].map(id => { const sc = F[id], r = X(sc); const p = r.pairs.find(q => q.a === 'A' && q.b === 'B'); const a = sc.shapes.find(s => s.id === 'A'), b = sc.shapes.find(s => s.id === 'B'); return [E(sc.title[lang]), p.gap === null ? `<span class="muted">${E(T.th.skip)}</span>` : p.gap, euclidGap(a, b).toFixed(2), verdictCell(p.verdict)]; });
  return `${T.euclidText.map(p => `<p>${p}</p>`).join('')}<div class="fig-row"><div class="fig">${Board({scene: F.diagonal, euclid: {a: 'A', b: 'B'}, pair: {a: 'A', b: 'B', rule: 'S.M1', limit: 2, phase: 'ytest'}}, {...FIG, id: 'fig-euclid'})}</div>${table(T.euclidHead, rows)}</div>`;
}
function auditBody(F) {
  const A = F.hand.shapes[0], B = F.hand.shapes[1];
  const inputs = [['hand A–B', A, B], ['tiny A–B', F.tiny.shapes[0], F.tiny.shapes[1]], ['A.x1 = 4.5', {...A, x1: 4.5}, B], ['A.x1 = 3', {...A, x1: 3}, B]];
  const rows = inputs.map(([name, a, b]) => {
    const v = validateLayout({units: 'DBU', shapes: [a, b], deck: F.hand.deck});
    const raw = yOverlap(a, b) ? horizGap(a, b) : null;
    return [`<code>${E(name)}</code>`, v.ok ? `<b>${horizGap(a, b)}</b>` : `<span class="badc">✗ ${E(v.errors.map(e => errText(LT, e)).join(' · '))}</span>`, raw ?? '—', legacyPythonGap(a, b) ?? '—'];
  });
  return `<p>${T.sourceIntro}</p><ul>${T.auditRules.map(([a, b]) => `<li><b>${E(a)}</b>: ${E(b)}</li>`).join('')}</ul>${table(T.auditHead, rows)}<p class="callout">${T.auditNote}</p>`;
}
function partBody(id, F) {
  const P = arr => arr.map(p => `<p>${p}</p>`).join('');
  if (id === 'why') return `${P(T.why)}<div class="fig wide-fig">${Board({scene: F.tiny, layer: 'M1', violations: X(F.tiny).violations, pair: {a: 'A', b: 'B', rule: 'S.M1', limit: 2, phase: 'verdict'}}, {width: 900, height: 540, lang, compact: false, id: 'fig-why', font: 20})}</div>${legendHtml(lang, ['M1', 'M2', 'VIA'])}`;
  if (id === 'terms') return `<div class="defs">${T.terms.map(d => `<article class="def"><div class="fig">${fig(F, d.fig)}</div><h4>${d.term}</h4><p>${d.text}</p></article>`).join('')}</div>`;
  if (id === 'contract') return P(T.contractText);
  if (id === 'worked') return `<p>${T.workedIntro}</p><div class="fig">${Board({scene: F.hand, violations: X(F.hand).violations, pair: {a: 'A', b: 'B', rule: 'S.M1', limit: 2, phase: 'verdict'}}, {...FIG, width: 760, height: 330, id: 'fig-worked'})}</div>${pairTable(F.hand)}${recordsList(F.hand)}<p class="callout">${T.workedNote}</p>`;
  if (id === 'algo') return `<p>${T.algoIntro}</p><pre class="code">${E(PSEUDO[lang].map((l, i) => `${String(i + 1).padStart(2)}  ${l}`).join('\n'))}</pre><ul>${PSEUDO_NOTES[lang].map(n => `<li>${n}</li>`).join('')}</ul>`;
  if (id === 'trace') return `<p>${T.traceIntro}</p><div class="fig-row"><div class="fig">${fig(F, 'rule')}</div>${deckTable(F.tiny)}</div>${pairTable(F.tiny)}${recordsList(F.tiny)}<p class="callout">${T.traceNote}</p>`;
  if (id === 'proof') return P(T.proofText);
  if (id === 'complexity') { const b = check(sceneLayout(F.big)); const P2 = b.rules.reduce((a, r) => a + r.pairs, 0); return `${P(T.complexityText)}${table(T.complexityHead, T.complexityRows.map(r => r.map(E)))}<p class="small muted">${E(F.big.title[lang])}: N = ${F.big.shapes.length}, R = ${b.rules.length}, P = ${P2}, V = ${b.violations.length}.</p><p>${T.complexityNote}</p>`; }
  if (id === 'counter') return counterBody(F);
  if (id === 'invalid') return invalidBody(F);
  if (id === 'overlap') return overlapBody(F);
  if (id === 'euclid') return euclidBody(F);
  if (id === 'source') return auditBody(F);
  if (id === 'limits') return P(T.limitsText);
  return '';
}

// ---------- challenges ----------
const store2 = {progress: () => store.get('progress'), drafts: () => store.get('drafts')};
function challengeCard(ch, F) {
  const c = T.ch[ch.id], ui = T.chUi;
  const field = k => {
    const o = ch.radio?.[k];
    if (o) return `<fieldset><legend>${E(c.labels[k])}</legend>${o.map(v => `<label><input type="radio" name="${ch.id}-${k}" value="${v}"> ${E(T.opt[v])}</label>`).join('')}</fieldset>`;
    return `<label class="numfield">${E(c.labels[k])} <input type="text" inputmode="numeric" name="${ch.id}-${k}" autocomplete="off" spellcheck="false"></label>`;
  };
  let extra = '';
  if (ch.id === 'c1') extra = `<div class="fig">${sceneBoard(F.hand, {...FIG, id: 'fig-c1'})}</div>`;
  if (ch.id === 'c2') extra = `<div class="fig">${sceneBoard(F.tiny, {...FIG, id: 'fig-c2'})}</div>`;
  if (ch.id === 'c3') extra = `<div class="fig-row"><div class="fig">${Board({scene: F.equal, violations: C3_BUGGY(F), student: true}, {...FIG, id: 'fig-c3'})}</div><pre class="code small">${E(JSON.stringify(C3_BUGGY(F)))}</pre></div>`;
  if (ch.id === 'c4') extra = `<div class="fig">${sceneBoard(F.ytouch, {...FIG, id: 'fig-c4'})}</div>`;
  if (ch.id === 'c7') extra = deckTable(F.multi);
  if (ch.id === 'c8') extra = `<div class="fig-row"><div class="fig">${sceneBoard(F.transfer, {...FIG, id: 'fig-c8'})}</div>${table(['ID', T.th.layer, '[x0, y0, x1, y1]'], C8_CANDIDATES.map(s => [s.id, s.layer, `<code>${E(fmtRect(s))}</code>`]))}</div>`;
  return `<article class="challenge" id="${ch.id}" data-id="${ch.id}">
    <header><h3>${E(c.title)}</h3><span class="tag cat">${E(T.cat[ch.category])}</span><span class="tag diff d${ch.difficulty}">${E(T.diff[ch.difficulty])}</span><span class="tag progress" data-k="progress"></span></header>
    <p class="goal"><b>${ui.goal}:</b> ${E(c.goal)}</p><p>${E(c.prompt)}</p>${extra}
    <form>${ch.fields.map(field).join('')}
      <div class="ch-actions">${ch.kind === 'state' ? `<button type="button" data-a="start">${ui.start}</button>` : ''}<button type="submit" class="primary">${ui.check}</button><button type="button" data-a="hint">${ui.hint1}</button><button type="button" data-a="answer">${ui.showAnswer}</button><button type="reset">${ui.retry}</button></div>
    </form>
    <div class="ch-hints" data-k="hints"></div><div class="ch-result" data-k="result" aria-live="polite"></div></article>`;
}

function wireChallenges(root, fixtures, lab) {
  const progress = store2.progress();
  const drafts = store2.drafts();
  const paint = () => root.querySelectorAll('.challenge').forEach(el => {
    const p = progress[el.dataset.id];
    const badge = el.querySelector('[data-k="progress"]');
    badge.textContent = p?.done ? (p.studied ? T.chUi.studied : T.chUi.independent) : T.chUi.notYet;
    badge.className = `tag progress ${p?.done ? (p.studied ? 'studied' : 'indep') : ''}`;
  });
  root.querySelectorAll('.challenge').forEach(el => {
    const ch = CHALLENGES.find(c => c.id === el.dataset.id), c = T.ch[ch.id];
    let hintLevel = 0;
    const form = el.querySelector('form');
    const answers = () => {
      const out = {};
      for (const k of ch.fields) {
        const inputs = [...form.querySelectorAll(`[name="${ch.id}-${k}"]`)];
        out[k] = inputs[0]?.type === 'radio' ? (inputs.find(i => i.checked)?.value ?? null) : (inputs[0]?.value ?? '');
      }
      return out;
    };
    for (const [k, v] of Object.entries(drafts[ch.id] ?? {})) {
      const inputs = [...form.querySelectorAll(`[name="${ch.id}-${k}"]`)];
      if (inputs[0]?.type === 'radio') inputs.forEach(i => { i.checked = i.value === v; });
      else if (inputs[0]) inputs[0].value = v ?? '';
    }
    const saveDraft = () => { drafts[ch.id] = answers(); store.set('drafts', drafts); };
    form.addEventListener('input', saveDraft);
    form.addEventListener('change', saveDraft);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const isState = ch.kind === 'state';
      const active = isState && lab.activeChallenge() === ch.id;
      const g = grade(ch.id, {state: active ? lab.getState() : null, answers: answers(), fixtures, ops: active ? lab.ops() : {}});
      const names = {...(c.labels ?? {}), ...(c.check ?? {})};
      const res = el.querySelector('[data-k="result"]');
      if (g.pass) {
        progress[ch.id] = {...(progress[ch.id] ?? {}), done: true, studied: Boolean(progress[ch.id]?.sawAnswer)};
        store.set('progress', progress);
        res.className = 'ch-result ok';
        res.innerHTML = `<b>${T.chUi.pass}</b> ${E(c.explain)}`;
      } else {
        res.className = 'ch-result bad';
        res.innerHTML = `<b>${T.chUi.fail}</b> ${g.checks.map(x => `<span class="${x.ok ? 'okc' : 'badc'}">${x.ok ? '✓' : '✗'} ${E(names[x.key] ?? x.key)}${x.got !== undefined && x.got !== null && !x.ok ? ` (${E(x.got)})` : ''}</span>`).join(' ')}`;
      }
      paint();
    });
    form.addEventListener('reset', () => {
      el.querySelector('[data-k="result"]').textContent = ''; hintLevel = 0; el.querySelector('[data-k="hints"]').innerHTML = '';
      const hb = el.querySelector('[data-a="hint"]'); hb.textContent = T.chUi.hint1; hb.disabled = false;
      delete drafts[ch.id]; store.set('drafts', drafts);
      if (ch.kind === 'state' && lab.activeChallenge() === ch.id) lab.setup(ch);
    });
    el.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'start') { lab.setup(ch); document.getElementById('lab').scrollIntoView(); }
      if (a === 'hint' && hintLevel < 2) {
        el.querySelector('[data-k="hints"]').insertAdjacentHTML('beforeend', `<p class="hint">${hintLevel === 0 ? T.chUi.hint1 : T.chUi.hint2}: ${E(c.hints[hintLevel])}</p>`);
        hintLevel++;
        e.target.textContent = T.chUi.hint2;
        e.target.disabled = hintLevel >= 2;
      }
      if (a === 'answer') {
        progress[ch.id] = {...(progress[ch.id] ?? {}), sawAnswer: true}; store.set('progress', progress);
        el.querySelector('[data-k="hints"]').insertAdjacentHTML('beforeend', `<p class="answer">${E(c.answer)}</p>`);
        paint();
      }
    });
  });
  paint();
}

function wireQuiz(root) {
  const saved = store.get('quiz');
  root.querySelectorAll('.quiz-item').forEach((el, i) => {
    const show = pick => {
      const q = T.quiz[i];
      const fb = el.querySelector('.fb');
      fb.className = `fb ${pick === q.ok ? 'ok' : 'bad'}`;
      fb.textContent = `${pick === q.ok ? '✓' : '✗'} ${q.why}`;
    };
    if (Number.isInteger(saved[i])) { const inp = el.querySelector(`input[value="${saved[i]}"]`); if (inp) { inp.checked = true; show(saved[i]); } }
    el.addEventListener('change', e => { const pick = Number(e.target.value); saved[i] = pick; store.set('quiz', saved); show(pick); });
  });
}

function wireSlides(root, manifest) {
  const slides = manifest?.[lang] ?? manifest?.zh;
  if (!slides?.length) { root.querySelector('.slide-view').textContent = '—'; return; }
  let i = 0;
  const show = () => {
    const s = slides[i];
    root.querySelector('.slide-img').src = s.img; root.querySelector('.slide-img').alt = s.title;
    root.querySelector('.slide-notes-text').textContent = s.notes;
    root.querySelector('.slide-page').textContent = T.page(i + 1, slides.length);
  };
  root.querySelector('[data-a="prev"]').addEventListener('click', () => { i = Math.max(0, i - 1); show(); });
  root.querySelector('[data-a="next"]').addEventListener('click', () => { i = Math.min(slides.length - 1, i + 1); show(); });
  show();
}

// ---------- Python result picture: the records the learner's check_spacing returned, drawn and compared ----------
export const PY_VIZ = ['hand', 'tiny', 'mix', 'transfer'];
function pyViz(root, fixtures) {
  const V = T.pyViz;
  const draw = (result, stale = false) => {
    const viz = result?.viz;
    if (!viz) { root.innerHTML = `<h4>${E(V.title)}</h4><p class="muted">${E(result ? V.bad : V.none)}</p>`; return; }
    const cards = Object.entries(viz).map(([sid, v]) => {
      const sc = fixtures[sid];
      if (!sc) return '';
      const ref = X(sc).violations;
      if (!v || !Array.isArray(v.violations)) return `<div class="pyviz-card bad"><h5>${E(sc.title[lang])}</h5><p class="bad">${E(v?.error ? V.raised : V.bad)}${v?.error ? `: ${E(v.error)}` : ''}</p></div>`;
      const got = v.violations.slice(0, 200);
      const d = diffViolations(got, ref);
      const ids = new Set(sc.shapes.map(s => s.id));
      const drawable = got.filter(x => x && Array.isArray(x.shapes) && x.shapes.length === 2 && x.shapes.every(s => ids.has(s)) && x.shapes[0] !== x.shapes[1]);
      const svg = Board({scene: sc, violations: drawable, student: true, overlay: ref}, {width: 440, height: 290, lang, compact: true, id: `pyviz-${sid}`});
      const probs = d.problems.slice(0, 6).map(p => `${V.codes[p.code] ?? p.code}${p.key ? ` ${p.key}` : ''}${p.got !== undefined ? ` (${p.got} ≠ ${p.want})` : ''}`);
      return `<div class="pyviz-card ${d.ok ? 'ok' : 'bad'}"><h5>${E(sc.title[lang])}</h5>${svg}
        <p class="small">${E(V.yours)} · ${E(V.ref)}</p><p>${E(V.count(got.length, ref.length))}</p>
        <p class="${d.ok ? 'okc' : 'badc'}">${d.ok ? '✓ ' + E(V.match) : `✗ ${E(V.mismatch)}: ${E(probs.join(' · '))}${d.problems.length > 6 ? ' …' : ''}`}</p></div>`;
    }).join('');
    root.innerHTML = `<h4>${E(V.title)}</h4>${stale ? `<p class="python-stale">${E(V.stale)}</p>` : ''}<div class="pyviz-grid">${cards}</div><p class="small muted">${E(V.noTrace)}</p>`;
  };
  draw(null);
  let last = null;
  return {result(r) { last = r; draw(r); }, stale() { if (last) draw(last, true); }};
}

const sec = (id, no, title, intro, body, cls = '') => `<section id="${id}" class="section ${cls}"><div class="wrap">
  <div class="section-head"><div><p class="eyebrow">${no} / ${E(T.nav.find(n => n[0] === id)?.[1] ?? '')}</p><h2>${title}</h2></div>${intro ? `<p>${intro}</p>` : ''}</div>${body}</div></section>`;
const BRAND = '<svg viewBox="0 0 26 26" aria-hidden="true"><rect x="3" y="8" width="7" height="10" fill="none" stroke="#0f6b5c" stroke-width="2.2"/><rect x="16" y="8" width="7" height="10" fill="none" stroke="#0f6b5c" stroke-width="2.2"/><path d="M10.5 13H15.5" stroke="#946a17" stroke-width="1.6"/><path d="M10.5 10.5V15.5M15.5 10.5V15.5" stroke="#946a17" stroke-width="1.2"/></svg>';

function wireNav() {
  const navLinks = [...document.querySelectorAll('.module-nav a')];
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle('active', a.hash === `#${en.target.id}`));
  }), {rootMargin: '-45% 0px -50% 0px'});
  navLinks.forEach(a => { const el = document.querySelector(a.hash); if (el) io.observe(el); });
}
const isStateHash = () => location.hash.startsWith('#state=');
/** Read #state= (or ?scene=) before anything scrolls, so a payload is never used as a CSS selector. */
function readLinkState(fixtures) {
  if (isStateHash()) {
    const raw = location.hash.slice('#state='.length);
    if (raw.length > MAX_STATE_CHARS * 4) return {kind: 'invalid', errors: [{code: 'too-long'}]};
    const d = decodeState(raw, {scenes: LAB_SCENES});
    return d.ok ? {kind: 'state', ...d} : {kind: 'invalid', errors: d.errors};
  }
  const sc = params.get('scene');
  if (sc && LAB_SCENES.includes(sc) && fixtures[sc]) return {kind: 'scene', scene: sc};
  return null;
}
const errList = errors => errors.map(e => (LT.err[e.code] ? errText(LT, e) : T.bench.errs[e.code] ?? e.code)).join(' · ');

// ---------- the phone bench: only the lab, no films, no Python runtime ----------
async function mainBench(app) {
  const fixtures = prepareFixtures(await data('data/fixtures.json'));
  const B = T.bench;
  const other = zh ? 'en' : 'zh';
  const full = `./?view=mobile&lang=${lang}#lab`;
  app.innerHTML = `<a class="skip" href="#main">${zh ? '跳到正文' : 'Skip to content'}</a>
  <header class="topbar bench-bar"><div class="wrap"><a class="brand" href="${full}">${BRAND}<span class="brand-name">DRC 04</span><span class="brand-sub">${E(B.title)}</span></a>
    <a class="btn small" href="${full}" data-k="full">← ${E(B.back)}</a>
    <div class="lang-switch" role="group" aria-label="Language">${zh ? `<span aria-current="true" lang="zh-CN">中文</span><a href="${langHref('en')}${location.hash}" lang="en" data-lang-switch>EN</a>` : `<a href="${langHref('zh')}${location.hash}" lang="zh-CN" data-lang-switch>中文</a><span aria-current="true" lang="en">EN</span>`}</div></div></header>
  <main id="main" class="bench-main"><section id="lab" class="section dark"><div class="wrap">
    <div data-k="sync"></div><div class="bench-note" data-k="note" aria-live="polite"></div><div class="bench-film" data-k="film"></div>
    <div data-k="lab" class="lab"></div>
    <p class="btn-row"><button type="button" class="btn small" data-a="defaults">${E(B.reset)}</button></p></div></section></main>
  <footer class="footer"><div class="wrap"><p>${T.footer}</p><p><a href="${full}">${E(B.back)}</a> · <a href="${langHref(other)}${location.hash}" data-lang-switch>${T.switchTo}</a></p></div></footer>`;
  const lab = createLab(app.querySelector('[data-k="lab"]'), {fixtures, text: T, lang, onChange: l => store.set('bench', l.save())});
  window.labApi = lab;
  const note = app.querySelector('[data-k="note"]');
  const say = (html, cls = '') => { note.className = `bench-note ${cls}`; note.innerHTML = html; };
  const room = roomFromHash();
  const link = room ? null : readLinkState(fixtures);
  if (room) {
    // opened from the sync code beside a film: the bench follows that film (sync/sync-ui.js)
    lab.loadScene('play');
    window.phoneSync = createPhoneSync(app.querySelector('[data-k="sync"]'), {lang, room, labRoot: app.querySelector('[data-k="lab"]'),
      loadState: (state, sel) => lab.loadState({...state, sel}, {banner: false})});
  } else if (link?.kind === 'state') {
    lab.loadState(link.state, {banner: false});
    const when = link.state.ts ? new Date(link.state.ts * 1000).toLocaleString(zh ? 'zh-CN' : 'en-GB') : '—';
    const extra = [link.stale ? B.stale : '', ...(link.warnings ?? []).map(w => (w.code === 'model' ? B.model : w.code === 'unknown-scene' ? B.unknown : ''))].filter(Boolean);
    say(`<p>${E(B.snapshot(when))}</p>${extra.map(x => `<p class="bad">${E(x)}</p>`).join('')}`, link.stale ? 'stale' : '');
    if (link.state.film) {
      const f = link.state.film;
      app.querySelector('[data-k="film"]').innerHTML = `<a class="btn small" href="./?view=mobile&lang=${lang}&film=${encodeURIComponent(f.film)}&t=${f.t}#films">${E(T.backToFilm)} · ${E(T.films[f.film].label)} · ${E(f.cue)}</a>`;
    }
  } else if (link?.kind === 'invalid') {
    lab.loadScene('play');
    say(`<p class="bad">${E(B.invalid)}${E(errList(link.errors))}</p>`, 'invalid');
  } else if (link?.kind === 'scene') {
    lab.loadScene(link.scene);
    say(`<p>${E(params.get('fb') === '1' ? B.fallback : fixtures[link.scene].title[lang])}</p>`);
  } else {
    const saved = store.get('bench', null);
    if (saved) lab.restore(saved); else lab.loadScene('play');
    say(`<p>${E(B.fresh)}</p>`);
  }
  app.querySelector('[data-a="defaults"]').addEventListener('click', () => {
    window.phoneSync?.leave();
    history.replaceState(null, '', `${location.pathname}?view=lab&lang=${lang}`);
    lab.loadScene('play'); say(`<p>${E(B.fresh)}</p>`); app.querySelector('[data-k="film"]').innerHTML = '';
  });
  window.appReady = true;
}

async function main() {
  // a new #state= link opened in an already-open tab only changes the hash: reload so it is validated like a fresh visit
  addEventListener('hashchange', () => { if (location.hash.startsWith('#state=') || location.hash.startsWith('#room=')) location.reload(); });
  const app = document.getElementById('app');
  app.textContent = T.loading;
  if (bench) return mainBench(app);
  const [{createPythonLab}, {createPlayer}, {CHECKPOINTS, createTryMount}, {createShare}] = await Promise.all([import('../python-lab/python-lab.js'), import('./player.js'), import('./tryit.js'), import('./qr.js')]);
  const [fx, films] = await Promise.all([data('data/fixtures.json'), data('data/films/index.json')]);
  const slidesManifest = await data('slides/manifest.json').catch(() => null);
  const fixtures = prepareFixtures(fx);
  const other = zh ? 'en' : 'zh';
  app.innerHTML = `
  <a class="skip" href="#main">${zh ? '跳到正文' : 'Skip to content'}</a>
  <header class="topbar"><div class="wrap"><a class="brand" href="./${lang === 'en' ? '?lang=en' : ''}">${BRAND}<span class="brand-name">DRC Lesson 04</span><span class="brand-sub">${E(T.title)}</span></a>
    <nav class="topnav" aria-label="${zh ? '页面' : 'Page'}"><a href="#films">${E(T.nav[1][1])}</a><a href="#lab">${E(T.nav[4][1])}</a><a href="#challenges">${E(T.nav[5][1])}</a><a href="${REPO}">GitHub</a></nav>
    <button type="button" class="btn small phone-entry" data-a="phone" title="${E(T.view.phoneHint)}">${E(T.view.phone)}</button>
    ${viewControl()}
    <div class="lang-switch" role="group" aria-label="Language">${zh ? `<span aria-current="true" lang="zh-CN">中文</span><a href="${langHref('en')}" lang="en" data-lang-switch>EN</a>` : `<a href="${langHref('zh')}" lang="zh-CN" data-lang-switch>中文</a><span aria-current="true" lang="en">EN</span>`}</div></div></header>
  <nav class="module-nav" aria-label="${zh ? '本课各部分' : 'Sections'}"><div class="wrap">${T.nav.map(([id, l, n]) => `<a href="#${id}"><span>${n}</span>${E(l)}</a>`).join('')}</div></nav>
  <main id="main">
  <header class="mod-hero"><div class="wrap"><div><p class="eyebrow">${E(T.eyebrow)}</p><h1>${E(T.title)}</h1><p class="sub">${E(T.heroSub)}</p><p class="byline">${E(T.meta)}</p></div>
    <aside class="factbox"><dl>${T.facts.map(([k, v]) => `<dt>${E(k)}</dt><dd>${E(v)}</dd>`).join('')}</dl></aside></div></header>
  ${howtoHtml(lang)}
  ${sec('goals', '01', T.outcomesTitle, '', `<div class="grid-2"><div><ol class="objectives">${T.outcomes.map(o => `<li>${o}</li>`).join('')}</ol></div>
    <div><h3>${T.problemTitle}</h3><div class="problem">${T.problem.map(([k, v]) => `<div><b>${E(k)}</b><p>${E(v)}</p></div>`).join('')}</div></div></div>`)}
  ${sec('films', '02', T.filmsTitle, T.filmsIntro, '<div data-k="player"></div>', 'dark')}
  ${sec('lesson', '03', T.lessonTitle, '', `<div class="lesson-layout"><nav class="lesson-toc">${T.parts.map(([id, t], i) => `<a href="#${id}"><span>03.${i + 1}</span>${E(t)}</a>`).join('')}</nav>
    <div class="prose wide">${T.parts.map(([id, t], i) => `<div class="lesson-part" id="${id}"><span class="part-no">03.${i + 1}</span><h3>${t}</h3>${partBody(id, fixtures)}</div>`).join('')}</div></div>`)}
  ${sec('slides', '04', T.slidesTitle, `${T.slidesIntro} <a href="slides/spacing-slides.${lang}.pdf">${T.slidesPdf}</a> · <a href="slides/spacing-slides.${lang}.pptx">${T.slidesPptx}</a>`,
    `<div class="slides slide-view"><div class="slide-bar"><button type="button" class="btn small" data-a="prev">${T.prev}</button><span class="pageno slide-page"></span><button type="button" class="btn small" data-a="next">${T.next}</button></div>
     <div class="slide-stage"><img class="slide-img" alt="" width="1600" height="900"></div><div class="slide-notes"><h4>${zh ? '讲稿' : 'Notes'}</h4><p class="slide-notes-text"></p></div></div>`)}
  ${sec('lab', '05', T.labTitle, T.labIntro, '<div data-k="lab" class="lab"></div>', 'dark')}
  ${sec('challenges', '06', T.challengesTitle, T.challengesIntro, `<div class="challenges">${CHALLENGES.map(ch => challengeCard(ch, fixtures)).join('')}</div>`)}
  ${sec('quiz', '07', T.quizTitle, '', T.quiz.map((q, i) => `<fieldset class="quiz-item"><legend><span>${String(i + 1).padStart(2, '0')}</span> ${E(q.q)}</legend>${q.a.map((a, j) => `<label><input type="radio" name="quiz-${i}" value="${j}"> ${E(a)}</label>`).join('')}<p class="fb" aria-live="polite"></p></fieldset>`).join(''))}
  ${sec('python', '08', T.pythonTitle, T.pythonIntro, `<div data-python-lab></div><div class="pyviz" data-k="pyviz" aria-live="polite"></div><details class="offline-practice"><summary>${zh ? '离线练习与下载（可选）' : 'Offline practice and download (optional)'}</summary><ol class="objectives">${T.pythonSteps.map(s => `<li>${s}</li>`).join('')}</ol><p class="btn-row"><a class="btn" href="downloads/spacing-python.zip" download>${T.pythonDownload}</a></p><p class="small muted">${T.pythonNote}</p></details>`)}
  ${sec('mistakes', '09', T.mistakesTitle, '', `<div class="mistakes">${T.mistakes.map(([a, b]) => `<div class="mistake"><h4>${a}</h4><p>${b}</p></div>`).join('')}</div>
    <div class="limits"><h3>${T.limitsTitle}</h3><ul class="prose">${T.limits.map(l => `<li>${l}</li>`).join('')}</ul></div>`)}
  ${sec('repro', '10', T.reproTitle, '', `<div class="grid-2"><div class="prose">${T.repro.map(p => `<p>${links(p)}</p>`).join('')}</div><div><h3>${T.sourcesTitle}</h3><ul class="credits-list">${T.sources.map(s => `<li>${links(s)}</li>`).join('')}</ul></div></div>`)}
  </main>
  <footer class="footer"><div class="wrap"><p>${T.footer}</p><p><a href="${REPO}">GitHub</a> · <a href="${langHref(other)}" data-lang-switch>${T.switchTo}</a> · ${viewControl()}</p></div></footer>`;
  let share = null;
  const savedLab = store.get('lab', null);
  const lab = createLab(app.querySelector('[data-k="lab"]'), {fixtures, text: T, lang, onChange: l => { store.set('lab', l.save?.() ?? null); share?.labChanged(); }, onPhone: () => share.open('bench')});
  if (savedLab) lab.restore(savedLab);
  window.labApi = lab; // exposed for the browser tests
  share = createShare({lang, getLab: () => lab});
  window.shareApi = share;
  app.querySelectorAll('[data-a="phone"]').forEach(b => b.addEventListener('click', () => share.open('course')));
  app.addEventListener('click', e => { const v = e.target.closest('[data-view-opt]'); if (v) setView(v.dataset.viewOpt); });
  window.filmPlayer = createPlayer(app.querySelector('[data-k="player"]'), {fixtures, films, text: T, lang, lab, checkpoints: {defs: CHECKPOINTS, mountTry: createTryMount(fixtures), storeKey: KEY},
    onPhone: (h, film) => {
      const state = h ? {scene: h.scene, chip: h.layout.chip, shapes: h.layout.shapes, deck: h.layout.deck, step: h.step, hidden: h.hidden ?? []} : null;
      share.open('bench', {film, state, sel: h?.selShape ?? null});
    }});
  {
    const P = window.filmPlayer;
    const frameState = () => {
      const c = P.current(), h = c?.state.board ? labHandoff(c.state) : null;
      if (!h) return null;
      const state = {scene: h.scene, chip: h.layout.chip, shapes: h.layout.shapes, deck: h.layout.deck, step: h.step, hidden: h.hidden ?? []};
      return {state, sel: h.selShape ?? null, key: JSON.stringify([state, h.selShape ?? null])};
    };
    const snapshotUrl = fr => {
      const {base} = shareBase(), c = P.current();
      if (!fr) return `${base}?view=lab&lang=${lang}`;
      return benchUrl(fr.state, lang, {sel: fr.sel, base, film: c ? {film: c.film, cue: c.state.cueId, t: c.t} : null, ts: Math.floor(Date.now() / 1000)}).url;
    };
    window.__frameKey = () => { const fr = frameState(); return fr && JSON.stringify([fr.state.shapes, fr.state.deck, fr.state.step]); }; // for the tests
    window.phoneHost = createHostPanel(P.phoneSlot, {lang, frameState, snapshotUrl, benchBase: () => shareBase(),
      player: {video: P.video, info: P.info, load: P.load, onLoaded: P.onLoaded, current: () => { const c = P.current(); return c && {t: c.t, cue: P.info()?.segments.find(x => x.id === c.state.cueId)?.title ?? ''}; }}});
  }
  wireChallenges(app.querySelector('#challenges'), fixtures, lab);
  wireQuiz(app.querySelector('#quiz'));
  wireSlides(app.querySelector('#slides'), slidesManifest);
  wireNav();
  // A state link opened in the full lesson goes into the lab (validated and recomputed here).
  const link = readLinkState(fixtures);
  if (link?.kind === 'state') lab.loadState(link.state);
  else if (link?.kind === 'scene') lab.loadScene(link.scene);
  // Keep the reader's place when switching language.
  app.querySelectorAll('[data-lang-switch]').forEach(a => a.addEventListener('click', () => {
    store.set('lab', lab.save());
    const c = window.filmPlayer.current();
    if (c) store.set('film', {film: c.film, vlang: c.vlang, t: c.t, cue: c.state.cueId});
    const nearest = [...document.querySelectorAll('section.section')].find(s => s.getBoundingClientRect().bottom > 80);
    if (nearest) a.href = `${a.getAttribute('href').split('#')[0]}#${nearest.id}`;
  }));
  const viz = pyViz(app.querySelector('[data-k="pyviz"]'), fixtures);
  window.pyVizApi = viz;
  const pyReady = createPythonLab(app.querySelector('[data-python-lab]'), {lang, onResult: r => viz.result(r), onEdit: () => viz.stale()});
  await window.filmPlayer.ready.catch(e => console.error(e));
  // Resume a film: after a language switch, or from a phone bench's "back to the film" link (?film=&t=).
  const savedFilm = store.get('film', null);
  const qFilm = params.get('film'), qT = Number(params.get('t'));
  const resume = savedFilm?.film ? savedFilm : (qFilm && T.films[qFilm] ? {film: qFilm, vlang: lang, t: Number.isFinite(qT) && qT >= 0 ? qT : 0} : null);
  if (resume) {
    store.set('film', null);
    await window.filmPlayer.load(resume.film, resume.vlang).catch(() => {});
    const v = window.filmPlayer.video;
    const seek = () => { v.currentTime = resume.t + 0.001; };
    if (v.readyState >= 1) seek(); else v.addEventListener('loadedmetadata', seek, {once: true});
  }
  if (link) document.getElementById('lab')?.scrollIntoView();
  else if (location.hash && /^#[A-Za-z][\w-]*$/.test(location.hash)) document.querySelector(location.hash)?.scrollIntoView();
  await pyReady;
  window.appReady = true;
}

main().catch(e => {
  document.getElementById('app').innerHTML = `<p class="fatal">${E(T.loadError)}${E(String(e.message ?? e))}</p>`;
  window.appError = String(e);
  console.error(e);
});
export {ROLE_COLOR, layerColor};

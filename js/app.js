/*
 *  麻雀ドリル — 画面制御
 *
 *  サーバは一切使わない。すべてブラウザ内で完結する。
 */
import { el, clear } from './ui.js';
import { handEl, tileEl } from './tiles.js';
import * as store from './store.js';

import * as shantenMode from './modes/shanten.js';
import * as ukeireMode  from './modes/ukeire.js';
import * as scoreMode   from './modes/score.js';
import * as waitMode    from './modes/wait.js';

const MODES = [shantenMode, ukeireMode, scoreMode, waitMode];
const BY_ID = Object.fromEntries(MODES.map(m => [m.meta.id, m]));

const app = document.getElementById('app');

/* ------------------------------------------------------------------ *
 *  ルーティング
 * ------------------------------------------------------------------ */

function route() {
    const hash = location.hash.replace(/^#\/?/, '');
    const [view, arg] = hash.split('/');
    clear(app);
    window.scrollTo(0, 0);
    if (view === 'q' && BY_ID[arg]) app.append(quizView(BY_ID[arg]));
    else if (view === 'stats') app.append(statsView());
    else app.append(homeView());
}

window.addEventListener('hashchange', route);

/* ------------------------------------------------------------------ *
 *  ホーム
 * ------------------------------------------------------------------ */

function homeView() {
    const t = store.totals();
    const wrap = el('div', { class: 'view' });

    wrap.append(el('header', { class: 'hero' },
        el('h1', { class: 'hero__title' }, '麻雀ドリル'),
        el('p', { class: 'hero__sub' }, 'リーチ麻雀の判断力を、ランダム出題で鍛える'),
    ));

    const list = el('div', { class: 'modes' });
    for (const m of MODES) {
        const s = store.modeStats(m.meta.id);
        const acc = store.pct(s.ok, s.n);
        list.append(el('a', { class: 'mode', href: `#/q/${m.meta.id}` },
            el('span', { class: 'mode__icon' }, tileEl(m.meta.tile)),
            el('span', { class: 'mode__body' },
                el('span', { class: 'mode__title' }, m.meta.title),
                el('span', { class: 'mode__sub' }, m.meta.subtitle),
            ),
            el('span', { class: 'mode__stat' },
                acc == null ? el('span', { class: 'mode__new' }, '未挑戦')
                            : [el('b', {}, `${acc}%`), el('small', {}, `${s.n}問`)]),
        ));
    }
    wrap.append(list);

    wrap.append(el('div', { class: 'homefoot' },
        el('a', { class: 'btn btn--ghost', href: '#/stats' }, '成績・苦手分野'),
        el('span', { class: 'homefoot__t' },
            t.n ? `通算 ${t.ok}/${t.n}問 正解（${store.pct(t.ok, t.n)}%）` : '記録はこの端末内にのみ保存されます'),
    ));

    return wrap;
}

/* ------------------------------------------------------------------ *
 *  成績
 * ------------------------------------------------------------------ */

function statsView() {
    const wrap = el('div', { class: 'view' });
    wrap.append(topbar('成績・苦手分野'));

    const t = store.totals();
    wrap.append(el('p', { class: 'stats__total' },
        t.n ? `通算 ${t.ok} / ${t.n} 問 正解（${store.pct(t.ok, t.n)}%）` : 'まだ記録がありません'));

    for (const m of MODES) {
        const s = store.modeStats(m.meta.id);
        if (!s.n) continue;
        const card = el('section', { class: 'statcard' },
            el('h2', {}, m.meta.title),
            bar(store.pct(s.ok, s.n), `${s.ok}/${s.n}`),
            el('p', { class: 'statcard__meta' }, `最高連続正解 ${s.best}`),
        );
        const tags = Object.entries(s.tags).sort((a, b) => a[0].localeCompare(b[0], 'ja', { numeric: true }));
        if (tags.length) {
            card.append(el('p', { class: 'ex__label' }, m.meta.tagTitle || '内訳'));
            const g = el('div', { class: 'tagstats' });
            for (const [tag, v] of tags) {
                const label = m.tagLabel ? m.tagLabel(tag) : tag;
                g.append(el('span', { class: 'tagstats__k' }, label),
                         bar(store.pct(v.ok, v.n), `${v.ok}/${v.n}`));
            }
            card.append(g);
        }
        wrap.append(card);
    }

    wrap.append(el('div', { class: 'homefoot' },
        el('button', {
            class: 'btn btn--ghost', onclick: () => {
                if (confirm('この端末に保存された成績をすべて消します。よろしいですか？')) {
                    store.reset();
                    route();
                }
            }
        }, '記録を消す')));

    return wrap;
}

function bar(p, text) {
    return el('span', { class: 'bar' },
        el('span', { class: 'bar__fill', style: `width:${p ?? 0}%` }),
        el('span', { class: 'bar__t' }, p == null ? '—' : `${p}%`),
        el('span', { class: 'bar__n' }, text));
}

function topbar(title) {
    return el('header', { class: 'topbar' },
        el('a', { class: 'topbar__back', href: '#/', 'aria-label': 'ホームへ' }, '←'),
        el('h1', { class: 'topbar__title' }, title));
}

/* ------------------------------------------------------------------ *
 *  出題画面
 * ------------------------------------------------------------------ */

function quizView(mode) {
    const wrap = el('div', { class: 'view view--quiz' });

    const statEl = el('div', { class: 'topbar__stat' });
    wrap.append(el('header', { class: 'topbar' },
        el('a', { class: 'topbar__back', href: '#/', 'aria-label': 'ホームへ' }, '←'),
        el('h1', { class: 'topbar__title' }, mode.meta.title),
        statEl));

    const promptEl  = el('p', { class: 'prompt' });
    const handEl_   = el('div', { class: 'handbox' });
    const asideEl   = el('div', { class: 'aside' });
    const choicesEl = el('div', { class: 'choices' });
    const fbEl      = el('div', { class: 'feedback', hidden: true });
    const nextEl    = el('button', { class: 'btn btn--primary next', hidden: true }, '次の問題');

    wrap.append(el('main', { class: 'quiz' },
        promptEl, handEl_, asideEl, choicesEl, fbEl),
        el('footer', { class: 'quizfoot' }, nextEl));

    let q = null;
    let answered = false;
    let selected = new Set();

    function refreshStat() {
        const s = store.modeStats(mode.meta.id);
        clear(statEl);
        statEl.append(el('span', {}, s.n ? `${store.pct(s.ok, s.n)}%` : '—'));
        statEl.append(el('small', {}, s.n ? `${s.ok}/${s.n}` : '0問'));
        if (s.streak > 1) statEl.append(el('em', {}, `${s.streak}連続`));
    }

    function nextQuestion() {
        q = mode.generate();
        answered = false;
        selected = new Set();

        clear(promptEl).append(q.prompt);
        clear(handEl_).append(handEl(q.hand));
        if (q.handNote) handEl_.append(el('span', { class: 'handbox__note' }, q.handNote));

        clear(asideEl);
        asideEl.hidden = !q.aside;
        if (q.aside) asideEl.append(q.aside);

        clear(choicesEl);
        choicesEl.classList.toggle('choices--tiles', q.choices.some(c => c.tile));
        q.choices.forEach((c, i) => {
            const btn = el('button', {
                class: 'choice',
                dataset: { value: String(c.value) },
                onclick: () => onPick(c, btn),
            });
            if (c.tile) btn.append(tileEl(c.tile));
            if (c.label) btn.append(el('span', { class: 'choice__label' }, c.label));
            if (c.sub) btn.append(el('small', { class: 'choice__sub' }, c.sub));
            btn.dataset.key = String(i + 1);
            choicesEl.append(btn);
        });

        if (q.multi) {
            const submit = el('button', { class: 'btn btn--primary submit', onclick: judge },
                '決定');
            choicesEl.after(submit);
        }

        fbEl.hidden = true;
        clear(fbEl);
        nextEl.hidden = true;
        refreshStat();
    }

    function onPick(c, btn) {
        if (answered) return;
        if (q.multi) {
            const v = String(c.value);
            if (selected.has(v)) { selected.delete(v); btn.classList.remove('is-on'); }
            else { selected.add(v); btn.classList.add('is-on'); }
            return;
        }
        selected = new Set([String(c.value)]);
        judge();
    }

    function judge() {
        if (answered) return;
        answered = true;

        const correct = new Set(q.correct.map(String));
        const ok = selected.size === correct.size &&
                   [...selected].every(v => correct.has(v));

        for (const btn of choicesEl.querySelectorAll('.choice')) {
            const v = btn.dataset.value;
            btn.disabled = true;
            if (correct.has(v)) {
                // 正解のうち選べなかったものは「取りこぼし」として区別する
                btn.classList.add(selected.has(v) ? 'is-correct' : 'is-missed');
            } else if (selected.has(v)) {
                btn.classList.add('is-wrong');
            }
        }
        const submit = wrap.querySelector('.submit');
        if (submit) submit.remove();

        store.record(mode.meta.id, ok, q.tags || []);
        refreshStat();

        clear(fbEl).append(
            el('div', { class: 'verdict ' + (ok ? 'is-ok' : 'is-ng') },
                el('span', { class: 'verdict__mark' }, ok ? '○' : '×'),
                el('span', {}, ok ? '正解' : '不正解')),
            q.explain());
        fbEl.hidden = false;
        nextEl.hidden = false;
        nextEl.focus({ preventScroll: true });
        fbEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    nextEl.addEventListener('click', nextQuestion);

    wrap.addEventListener('keydown', onKey);
    document.addEventListener('keydown', onKey);
    function onKey(e) {
        if (!document.body.contains(wrap)) {
            document.removeEventListener('keydown', onKey);
            return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
            if (answered) { e.preventDefault(); nextQuestion(); }
            else if (q.multi) { e.preventDefault(); judge(); }
            return;
        }
        const n = Number(e.key);
        if (Number.isInteger(n) && n >= 1 && n <= 9) {
            const btn = choicesEl.querySelector(`.choice[data-key="${n}"]`);
            if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
        }
    }

    nextQuestion();
    return wrap;
}

/* ------------------------------------------------------------------ */

route();

/*
 *  成績の保存
 *
 *  サーバは使わない。ブラウザの localStorage にのみ保存する。
 *  形式:
 *    { v: 1, modes: { <modeId>: { n, ok, streak, best,
 *                                 tags: { <tag>: { n, ok } } } } }
 */
const KEY = 'mahjong-drill.v1';

let cache = null;

function blank() {
    return { v: 1, modes: {} };
}

export function load() {
    if (cache) return cache;
    try {
        const raw = localStorage.getItem(KEY);
        cache = raw ? JSON.parse(raw) : blank();
        if (!cache || cache.v !== 1 || typeof cache.modes !== 'object') cache = blank();
    } catch {
        cache = blank();
    }
    return cache;
}

function persist() {
    try {
        localStorage.setItem(KEY, JSON.stringify(cache));
    } catch {
        /* プライベートブラウズ等で保存できない場合は成績を残さないだけ */
    }
}

export function modeStats(modeId) {
    const d = load();
    return d.modes[modeId] || { n: 0, ok: 0, streak: 0, best: 0, tags: {} };
}

/** 1問の結果を記録する。tags は苦手分野の集計キー。 */
export function record(modeId, correct, tags = []) {
    const d = load();
    const m = d.modes[modeId] || (d.modes[modeId] = { n: 0, ok: 0, streak: 0, best: 0, tags: {} });
    m.n++;
    if (correct) {
        m.ok++;
        m.streak++;
        if (m.streak > m.best) m.best = m.streak;
    } else {
        m.streak = 0;
    }
    for (const tag of tags) {
        const t = m.tags[tag] || (m.tags[tag] = { n: 0, ok: 0 });
        t.n++;
        if (correct) t.ok++;
    }
    persist();
    return m;
}

export function totals() {
    const d = load();
    let n = 0, ok = 0;
    for (const m of Object.values(d.modes)) { n += m.n; ok += m.ok; }
    return { n, ok };
}

export function reset() {
    cache = blank();
    persist();
}

export function pct(ok, n) {
    return n ? Math.round((ok / n) * 100) : null;
}

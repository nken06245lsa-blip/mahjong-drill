/*
 *  出題用の手牌生成
 *
 *  完全にランダムな13枚はシャンテン数が3〜5に偏り練習にならないので、
 *  面子・搭子・対子・浮き牌を組み合わせて「ありそうな手牌」を作り、
 *  狙ったシャンテン数になったものを採用する(棄却サンプリング)。
 */
import { pick, shanten, waits, sortTiles } from './mahjong.js';

const SUITS3 = ['m', 'p', 's'];

/**
 * counts に tiles を足す。1種4枚を超えるなら足さずに false を返す。
 * tiles には刻子・対子のように同じ牌が複数入るので、
 * 「tiles 内の枚数」も合わせて数えないと5枚目を作ってしまう。
 */
function tryAdd(counts, tiles) {
    const add = {};
    for (const p of tiles) add[p] = (add[p] || 0) + 1;
    for (const p in add) if ((counts[p] || 0) + add[p] > 4) return false;
    for (const p of tiles) counts[p] = (counts[p] || 0) + 1;
    return true;
}

function toTiles(counts) {
    const out = [];
    for (const [p, n] of Object.entries(counts)) for (let i = 0; i < n; i++) out.push(p);
    return sortTiles(out);
}

/* --- 部品 ------------------------------------------------------------ */

function randShunzi(suits = SUITS3) {
    const s = pick(suits), n = 1 + Math.floor(Math.random() * 7);
    return [s + n, s + (n + 1), s + (n + 2)];
}
function randKezi(suits = SUITS3, withZi = true) {
    const p = withZi ? randTile(suits) : randShupai(suits);
    return [p, p, p];
}
function randDuizi(suits = SUITS3, withZi = true) {
    const p = withZi ? randTile(suits) : randShupai(suits);
    return [p, p];
}
/** 搭子: 両面 / 嵌張 / 辺張 */
function randDazi(suits = SUITS3) {
    const s = pick(suits);
    const kind = pick(['ryanmen', 'ryanmen', 'ryanmen', 'kanchan', 'penchan']);
    if (kind === 'kanchan') {
        const n = 1 + Math.floor(Math.random() * 7);
        return [s + n, s + (n + 2)];
    }
    if (kind === 'penchan') {
        return Math.random() < 0.5 ? [s + 1, s + 2] : [s + 8, s + 9];
    }
    const n = 2 + Math.floor(Math.random() * 6);   // 2..7 → 両面
    return [s + n, s + (n + 1)];
}
function randShupai(suits = SUITS3) {
    return pick(suits) + (1 + Math.floor(Math.random() * 9));
}
function randTile(suits = SUITS3) {
    return Math.random() < 0.22 ? 'z' + (1 + Math.floor(Math.random() * 7))
                                : randShupai(suits);
}

/* --- 13枚の手牌を1つ組み立てる -------------------------------------- */

function buildHand({ suits = SUITS3, withZi = true, size = 13 } = {}) {
    const counts = {};
    let left = size;

    const nMelds = pick([0, 1, 1, 2, 2, 2, 3, 3, 3, 4]);
    for (let i = 0; i < nMelds && left >= 3; i++) {
        const m = Math.random() < 0.82 ? randShunzi(suits) : randKezi(suits, withZi);
        if (tryAdd(counts, m)) left -= 3;
    }
    if (left >= 2 && Math.random() < 0.88) {
        if (tryAdd(counts, randDuizi(suits, withZi))) left -= 2;
    }
    while (left >= 2 && Math.random() < 0.65) {
        const d = Math.random() < 0.8 ? randDazi(suits) : randDuizi(suits, withZi);
        if (tryAdd(counts, d)) left -= 2; else break;
    }
    let guard = 0;
    while (left > 0 && guard++ < 60) {
        if (tryAdd(counts, [withZi ? randTile(suits) : randShupai(suits)])) left -= 1;
    }
    if (left !== 0) return null;
    return toTiles(counts);
}

/* --- 公開API -------------------------------------------------------- */

/** シャンテン数の出題分布。テンパイ〜2シャンテン中心。 */
const SHANTEN_WEIGHTS = [
    [0, 22], [1, 30], [2, 24], [3, 14], [4, 8], [5, 2],
];

function weightedShanten() {
    const total = SHANTEN_WEIGHTS.reduce((a, [, w]) => a + w, 0);
    let r = Math.random() * total;
    for (const [v, w] of SHANTEN_WEIGHTS) { if ((r -= w) < 0) return v; }
    return 1;
}

/**
 * 13枚の手牌を生成する。
 * want で狙いのシャンテン数を指定できる(省略時は分布から抽選)。
 * → { tiles, shanten }
 */
export function randomHand13(want = null) {
    const target = want ?? weightedShanten();
    let fallback = null;
    for (let i = 0; i < 400; i++) {
        const tiles = buildHand();
        if (!tiles) continue;
        const s = shanten(tiles);
        if (s === target) return { tiles, shanten: s };
        if (s >= 0 && s <= 6 && !fallback) fallback = { tiles, shanten: s };
    }
    return fallback ?? { tiles: buildHand() ?? [], shanten: 0 };
}

/**
 * 14枚の手牌(打牌を選ぶ問題用)。
 * 打牌後の最小シャンテン数が minShanten..maxShanten に収まるものを返す。
 */
export function randomHand14({ minShanten = 0, maxShanten = 3 } = {}) {
    for (let i = 0; i < 400; i++) {
        const tiles = buildHand({ size: 14 });
        if (!tiles) continue;
        const best = Math.min(...[...new Set(tiles)].map(
            p => shanten(removeOne(tiles, p))));
        if (best >= minShanten && best <= maxShanten) return { tiles, shanten: best };
    }
    return { tiles: buildHand({ size: 14 }) ?? [], shanten: 0 };
}

function removeOne(tiles, p) {
    const r = tiles.slice();
    r.splice(r.indexOf(p), 1);
    return r;
}

/**
 * 門前の和了形(14枚)と和了牌を生成する。
 *   opts.tsumo / opts.dealer などの条件で役があるものだけを返す。
 * → { tiles, winTile } / 作れなければ null
 */
export function randomWinningHand(scoreFn, opts) {
    for (let i = 0; i < 500; i++) {
        const tiles = Math.random() < 0.12 ? buildChiitoitsu() : buildWinShape();
        if (!tiles) continue;

        // 和了牌の候補: 抜くとテンパイで、その牌が待ちに含まれるもの
        const cands = [...new Set(tiles)].filter(p => {
            const rest = removeOne(tiles, p);
            return shanten(rest) === 0 && waits(rest).includes(p);
        });
        if (!cands.length) continue;

        const winTile = pick(cands);
        const r = scoreFn(tiles, winTile, opts);
        if (!r || !r.defen) continue;      // 役なしは出題しない
        return { tiles, winTile, result: r };
    }
    return null;
}

/** 4面子1雀頭の形を組む。 */
function buildWinShape() {
    const counts = {};
    for (let i = 0; i < 4; i++) {
        const m = Math.random() < 0.72 ? randShunzi() : randKezi(SUITS3, true);
        if (!tryAdd(counts, m)) return null;
    }
    if (!tryAdd(counts, randDuizi(SUITS3, true))) return null;
    return toTiles(counts);
}

/** 七対子の形を組む。 */
function buildChiitoitsu() {
    const counts = {};
    let guard = 0;
    while (Object.values(counts).reduce((a, b) => a + b, 0) < 14) {
        if (guard++ > 200) return null;
        const p = randTile();
        if (counts[p]) continue;
        tryAdd(counts, [p, p]);
    }
    return toTiles(counts);
}

/**
 * 一色系のテンパイ手牌(多面待ち練習用)。
 *   minWaits : 待ち牌の種類数の下限
 * → { tiles, waits, suit }
 */
export function randomChinitsuTenpai({ minWaits = 2, chinitsu = true } = {}) {
    let fallback = null;
    for (let i = 0; i < 600; i++) {
        const suit = pick(SUITS3);
        const tiles = chinitsu
            ? buildHand({ suits: [suit], withZi: false })
            : buildHand({ suits: [suit, pick(SUITS3.filter(s => s !== suit))] });
        if (!tiles) continue;
        if (shanten(tiles) !== 0) continue;
        const w = waits(tiles);
        if (w.length >= minWaits) return { tiles, waits: w, suit };
        if (w.length >= 1 && !fallback) fallback = { tiles, waits: w, suit };
    }
    return fallback ?? randomChinitsuTenpai({ minWaits: 1, chinitsu });
}

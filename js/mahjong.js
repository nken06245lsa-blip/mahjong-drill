/*
 *  麻雀ドメインロジック
 *
 *  シャンテン数・受け入れ・待ち・点数の計算はすべて vendor/majiang-core.js
 *  (@kobalab/majiang-core, MIT) に委譲する。ここにあるのは牌山の生成と、
 *  ライブラリの結果を出題に使いやすい形へ整えるラッパのみ。
 */
import { Shoupai, Util } from './vendor/majiang-core.js';

export const SUITS = ['m', 'p', 's', 'z'];

/** 34種の牌。赤ドラ(m0/p0/s0)は出題では使わない。 */
export const TILE_TYPES = (() => {
    const t = [];
    for (const s of ['m', 'p', 's']) for (let n = 1; n <= 9; n++) t.push(s + n);
    for (let n = 1; n <= 7; n++) t.push('z' + n);
    return t;
})();

const ZI_NAMES = ['', '東', '南', '西', '北', '白', '發', '中'];

/** 'm1' → '一萬' のような読み上げ用の名前。 */
export function tileName(p) {
    const s = p[0], n = +p[1];
    if (s === 'z') return ZI_NAMES[n];
    return n + { m: '萬', p: '筒', s: '索' }[s];
}

/** 牌を m→p→s→z、数字昇順で並べるための比較キー。 */
export function tileOrder(p) {
    return SUITS.indexOf(p[0]) * 10 + (+p[1] || 5);
}

export function sortTiles(tiles) {
    return tiles.slice().sort((a, b) => tileOrder(a) - tileOrder(b));
}

/** 牌の配列 → 'm123p456s789z11' 形式の文字列。 */
export function toPaistr(tiles) {
    let out = '';
    for (const s of SUITS) {
        const nn = sortTiles(tiles).filter(p => p[0] === s).map(p => p[1]);
        if (nn.length) out += s + nn.join('');
    }
    return out;
}

/** 'm123p456' 形式の文字列 → 牌の配列。 */
export function fromPaistr(paistr) {
    const tiles = [];
    for (const chunk of paistr.match(/[mpsz]\d+/g) || []) {
        for (const n of chunk.slice(1)) tiles.push(chunk[0] + n);
    }
    return tiles;
}

/* ------------------------------------------------------------------ *
 *  牌山
 * ------------------------------------------------------------------ */

/** 136枚の牌山(赤ドラなし)。 */
export function newWall() {
    const wall = [];
    for (const p of TILE_TYPES) for (let i = 0; i < 4; i++) wall.push(p);
    return shuffle(wall);
}

export function shuffle(a) {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [r[i], r[j]] = [r[j], r[i]];
    }
    return r;
}

export function pick(a) {
    return a[Math.floor(Math.random() * a.length)];
}

/* ------------------------------------------------------------------ *
 *  シャンテン数・受け入れ
 * ------------------------------------------------------------------ */

export function shoupaiOf(tiles) {
    return Shoupai.fromString(toPaistr(tiles));
}

/**
 * シャンテン数。和了なら -1、テンパイなら 0。
 * 13枚の手牌を渡すこと。
 */
export function shanten(tiles) {
    return Util.xiangting(shoupaiOf(tiles));
}

/** 標準形/七対子/国士のそれぞれのシャンテン数。解説で使う。 */
export function shantenBreakdown(tiles) {
    const sp = shoupaiOf(tiles);
    return {
        normal:     Util.xiangting_yiban(sp),
        chiitoitsu: Util.xiangting_qidui(sp),
        kokushi:    Util.xiangting_guoshi(sp),
    };
}

/**
 * 13枚の手牌に対する有効牌(シャンテン数が進む牌)と残り枚数。
 * seen には手牌以外に場に見えている牌を渡せる。
 * → { tiles: ['m3', ...], counts: { m3: 4, ... }, total: 12 }
 */
export function ukeire(tiles, seen = []) {
    const sp = shoupaiOf(tiles);
    const advance = Util.tingpai(sp) || [];
    const used = countTiles(tiles.concat(seen));
    const counts = {};
    let total = 0;
    for (const p of advance) {
        const n = 4 - (used[p] || 0);
        if (n <= 0) continue;
        counts[p] = n;
        total += n;
    }
    return { tiles: advance.filter(p => counts[p]), counts, total };
}

export function countTiles(tiles) {
    const c = {};
    for (const p of tiles) c[p] = (c[p] || 0) + 1;
    return c;
}

/**
 * 14枚の手牌について、打牌候補ごとのシャンテン数と受け入れを求める。
 * → [{ discard, shanten, ukeire, total }] を「シャンテン数が小さく、
 *    受け入れが広い」順に並べて返す。
 */
export function analyzeDiscards(tiles, seen = []) {
    const uniq = [...new Set(tiles)];
    const rows = uniq.map(discard => {
        const rest = removeOne(tiles, discard);
        const uk = ukeire(rest, seen);
        return {
            discard,
            shanten: shanten(rest),
            ukeire: uk.tiles,
            counts: uk.counts,
            total: uk.total,
        };
    });
    rows.sort((a, b) => a.shanten - b.shanten || b.total - a.total ||
                        tileOrder(a.discard) - tileOrder(b.discard));
    return rows;
}

export function removeOne(tiles, p) {
    const r = tiles.slice();
    r.splice(r.indexOf(p), 1);
    return r;
}

/* ------------------------------------------------------------------ *
 *  待ち牌
 * ------------------------------------------------------------------ */

/** テンパイ手牌(13枚)の待ち牌。テンパイでなければ空配列。 */
export function waits(tiles) {
    if (shanten(tiles) !== 0) return [];
    return Util.tingpai(shoupaiOf(tiles)) || [];
}

/* ------------------------------------------------------------------ *
 *  和了点
 * ------------------------------------------------------------------ */

/**
 * 和了点計算。
 *   tiles   : 和了形14枚(自摸牌/ロン牌を含む)
 *   winTile : 和了牌
 *   opts    : { tsumo, dealer, zhuangfeng, baopai, lizhi, ... }
 * majiang-core の hule() をそのまま呼び、{ hupai, fu, fanshu, defen } を返す。
 */
export function score(tiles, winTile, opts = {}) {
    const rest = removeOne(tiles, winTile);
    const sp = Shoupai.fromString(toPaistr(rest));
    const param = Util.hule_param({
        zhuangfeng: opts.zhuangfeng ?? 0,
        menfeng:    opts.dealer ? 0 : (opts.menfeng ?? 1),
        baopai:     opts.baopai ?? [],
        lizhi:      opts.lizhi ?? 0,
    });
    if (opts.tsumo) {
        sp.zimo(winTile);
        return Util.hule(sp, null, param);
    }
    // ロン。'-' は上家からの出和了(点数配分の相手を決めるだけで符翻には無関係)。
    return Util.hule(sp, winTile + '-', param);
}

/**
 * 選択肢のダミー用に「ありうる和了点」の一覧を作る。
 * 正解そのものは必ず score()（＝ライブラリ）から取ること。ここで作るのは
 * あくまで誤答候補で、麻雀の点数計算式(符 × 2^(2+翻) を基本点とする)を
 * 素直に展開しただけのもの。
 */
export function plausibleScores({ dealer, tsumo }) {
    const set = new Set();
    const bases = [];
    // 実際に成立しうる符と飜の組み合わせだけを使う
    // (20符1飜・25符1飜のような存在しない組み合わせを誤答に混ぜないため)
    for (const [fu, minHan] of [[20, 2], [25, 2], [30, 1], [40, 1], [50, 1],
                                [60, 1], [70, 1], [80, 1], [100, 1]]) {
        for (let han = minHan; han <= 4; han++) {
            bases.push(Math.min(fu * (1 << (2 + han)), 2000));
        }
    }
    bases.push(2000, 3000, 4000, 6000, 8000, 16000, 24000, 32000);  // 満貫〜役満クラス
    const up = x => Math.ceil(x / 100) * 100;
    for (const base of bases) {
        if (tsumo) {
            const zhuangjia = up(base * 2), sanjia = up(base);
            set.add(dealer ? zhuangjia * 3 : zhuangjia + sanjia * 2);
        } else {
            set.add(up(base * (dealer ? 6 : 4)));
        }
    }
    return [...set].sort((a, b) => a - b);
}

/** 正解の近くから誤答をn個選ぶ。 */
export function nearbyChoices(all, correct, n) {
    const cands = all.filter(v => v !== correct)
                     .sort((a, b) => Math.abs(a - correct) - Math.abs(b - correct));
    return cands.slice(0, n);
}

/** 和了形の面子構成(複数解釈があれば全て)。解説で使う。 */
export function decompose(tiles, winTile, tsumo) {
    const rest = removeOne(tiles, winTile);
    const sp = Shoupai.fromString(toPaistr(rest));
    if (tsumo) {
        sp.zimo(winTile);
        return Util.hule_mianzi(sp, null);
    }
    return Util.hule_mianzi(sp, winTile + '-');
}

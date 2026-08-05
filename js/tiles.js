/*
 *  牌の描画
 *
 *  牌画は FluffyStuff/riichi-mahjong-tiles (CC0 / public domain) の SVG。
 *  tiles/front.svg を背景に、tiles/<牌>.svg を重ねて1枚の牌にする。
 */
import { tileName, SUITS } from './mahjong.js';

/** 1枚の牌の要素を作る。 */
export function tileEl(p, { small = false } = {}) {
    const el = document.createElement('span');
    el.className = 'tile' + (small ? ' tile--sm' : '');
    el.dataset.tile = p;
    const img = document.createElement('img');
    img.src = `tiles/${p}.svg`;
    img.alt = tileName(p);
    img.loading = 'eager';
    img.draggable = false;
    el.appendChild(img);
    return el;
}

/** 牌の並び。色ごとに少し隙間を空ける。 */
export function handEl(tiles, { small = false, mark = [] } = {}) {
    const row = document.createElement('div');
    row.className = 'hand' + (small ? ' hand--sm' : '');
    let prevSuit = null;
    tiles.forEach((p, i) => {
        if (prevSuit && p[0] !== prevSuit) {
            const gap = document.createElement('span');
            gap.className = 'hand__gap';
            row.appendChild(gap);
        }
        prevSuit = p[0];
        const t = tileEl(p, { small });
        if (mark.includes(i)) t.classList.add('is-marked');
        row.appendChild(t);
    });
    return row;
}

/** 牌の列を1つの要素にまとめる(解説の中で使う小さい並び)。 */
export function tileRow(tiles, { small = true } = {}) {
    const row = document.createElement('span');
    row.className = 'tilerow';
    for (const p of tiles) row.appendChild(tileEl(p, { small }));
    return row;
}

/** 面子表記 'm234' / 'z11-!' などを牌の配列に開く。 */
export function mianziTiles(m) {
    const s = m[0];
    return (m.slice(1).match(/\d/g) || []).map(n => s + (n === '0' ? '5' : n));
}

export { tileName, SUITS };

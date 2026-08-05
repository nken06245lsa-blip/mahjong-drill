/*
 *  カテゴリ(4) 清一色の多面待ち・待ち牌当て
 *
 *  一色のテンパイ形を出し、待ち牌を「すべて」選ばせる。
 *  解説では待ち牌ごとの面子分解を並べ、なぜその形で待ちになるかを見せる。
 */
import { waits, tileName, countTiles } from '../mahjong.js';
import { randomChinitsuTenpai } from '../generate.js';
import { tileRow, mianziTiles } from '../tiles.js';
import { decompose } from '../mahjong.js';
import { el } from '../ui.js';

export const meta = {
    id: 'wait',
    title: '清一色の多面待ち',
    subtitle: '待ち牌をすべて見つける',
    tile: 's8',
    tagTitle: '待ちの面数別',
};

export const tagLabel = tag => `${tag}面待ち`;

export function generate() {
    const { tiles, waits: w, suit } = randomChinitsuTenpai({ minWaits: 2 });
    const used = countTiles(tiles);

    // 選択肢はその色の1〜9すべて。絞らないことで「どこが待ちか」を自分で判断させる。
    const choices = [];
    for (let n = 1; n <= 9; n++) choices.push({ value: suit + n, tile: suit + n });

    return {
        hand: tiles,
        handNote: 'テンパイ・13枚',
        prompt: '待ち牌をすべて選んでください。',
        choices,
        correct: w,
        multi: true,
        tags: [String(w.length)],
        explain: () => explain(tiles, w, used),
    };
}

function explain(tiles, w, used) {
    const box = el('div', { class: 'ex' });

    const total = w.reduce((a, p) => a + Math.max(0, 4 - (used[p] || 0)), 0);
    box.append(el('p', { class: 'ex__head' },
        el('span', {}, `${w.length}面待ち — `),
        tileRow(w),
        el('span', {}, ` （${w.map(tileName).join('・')}）残り${total}枚`)));

    box.append(el('p', { class: 'ex__label' }, '待ち牌ごとの和了形'));

    const list = el('ul', { class: 'exlist' });
    for (const p of w) {
        const forms = decompose(tiles.concat(p), p, false);
        list.append(el('li', { class: 'waititem' },
            el('div', { class: 'waititem__head' },
                tileRow([p]),
                el('span', {}, `${tileName(p)}で和了`),
                el('span', { class: 'exrow__sub' },
                    `残り${Math.max(0, 4 - (used[p] || 0))}枚`
                    + (forms.length > 1 ? ` ・ 解釈${forms.length}通り` : ''))),
            el('div', { class: 'waitform' },
                ...(forms[0] || []).map(m => tileRow(mianziTiles(m))))));
    }
    box.append(list);

    return box;
}

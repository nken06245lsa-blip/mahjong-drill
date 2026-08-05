/*
 *  カテゴリ(1) 牌効率・シャンテン数判断
 */
import { shantenBreakdown, ukeire, tileName } from '../mahjong.js';
import { randomHand13 } from '../generate.js';
import { tileRow } from '../tiles.js';
import { el, tagLabelShanten } from '../ui.js';

export const meta = {
    id: 'shanten',
    title: 'シャンテン数判断',
    subtitle: '手牌を見て、和了まで何手か',
    tile: 'm3',
    tagTitle: 'シャンテン数別',
};

const LABELS = ['テンパイ', '1シャンテン', '2シャンテン', '3シャンテン',
                '4シャンテン', '5シャンテン', '6シャンテン'];

/** 成績画面での内訳ラベル。 */
export const tagLabel = tagLabelShanten;

export function generate() {
    const { tiles, shanten: s } = randomHand13();
    const bd = shantenBreakdown(tiles);
    const uk = ukeire(tiles);

    return {
        hand: tiles,
        handNote: '13枚',
        prompt: 'この手牌のシャンテン数は？',
        choices: LABELS.map((label, v) => ({
            value: v,
            label,
            sub: v === 0 ? 'あと1枚で和了' : `あと${v}枚でテンパイ`,
        })),
        correct: [s],
        multi: false,
        tags: [String(s)],
        explain: () => explain(s, bd, uk),
    };
}

function explain(s, bd, uk) {
    const box = el('div', { class: 'ex' });

    box.append(el('p', { class: 'ex__head' },
        `正解は ${LABELS[s]}（シャンテン数 ${s}）。`));

    const rows = [
        ['通常形（4面子1雀頭）', bd.normal],
        ['七対子', bd.chiitoitsu],
        ['国士無双', bd.kokushi],
    ].filter(([, v]) => Number.isFinite(v));

    const table = el('div', { class: 'ex__grid' });
    for (const [name, v] of rows) {
        table.append(
            el('span', { class: 'ex__k' }, name),
            el('span', { class: 'ex__v' + (v === s ? ' is-best' : '') },
               v === 0 ? 'テンパイ' : `${v}シャンテン`));
    }
    box.append(el('p', { class: 'ex__label' }, '数え方の内訳'), table);

    if (uk.tiles.length) {
        box.append(el('p', { class: 'ex__label' }, s === 0
            ? `待ち牌（この牌で和了） 残り${uk.total}枚`
            : `有効牌（引くとシャンテン数が進む牌） 残り${uk.total}枚`));
        const line = el('div', { class: 'ex__tiles' });
        for (const p of uk.tiles) {
            line.append(el('span', { class: 'ukhit' },
                tileRow([p]), el('small', {}, `${uk.counts[p]}枚`)));
        }
        box.append(line);
        box.append(el('p', { class: 'ex__note' }, s === 0
            ? `${uk.tiles.map(tileName).join('・')} が来れば和了です。`
            : `${uk.tiles.map(tileName).join('・')} のどれかを引けば ${LABELS[s - 1]} になります。`));
    }
    return box;
}

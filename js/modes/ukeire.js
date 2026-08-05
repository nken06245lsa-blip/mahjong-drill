/*
 *  カテゴリ(2) 受け入れ枚数（有効牌）が広くなる打牌選択
 *
 *  選択肢はすべて「打牌後のシャンテン数が同じ」ものだけに絞っている。
 *  そうしないと「シャンテン数を戻して受け入れを広げる打牌」と比較することになり、
 *  何を正解とすべきかが曖昧になるため。
 */
import { analyzeDiscards, tileName, shuffle } from '../mahjong.js';
import { randomHand14 } from '../generate.js';
import { tileRow } from '../tiles.js';
import { el } from '../ui.js';

export const meta = {
    id: 'ukeire',
    title: '受け入れ枚数・打牌選択',
    subtitle: '受け入れが最も広くなる1枚を切る',
    tile: 'p5',
    tagTitle: '打牌後のシャンテン数別',
};

export const tagLabel = tag => (tag === '0' ? 'テンパイになる形' : `${tag}シャンテンの形`);

const MAX_CHOICES = 4;

export function generate() {
    const q = build();
    const { rows, pool, best, choices, minS } = q;

    return {
        hand: q.tiles,
        handNote: '14枚',
        prompt: 'この14枚から1枚切ります。受け入れ（有効牌）が最も広くなるのはどれ？',
        choices: choices.map(r => ({ value: r.discard, tile: r.discard })),
        correct: [best.discard],
        multi: false,
        tags: [String(minS)],
        explain: () => explain(rows, pool, best, minS),
    };
}

/** 出題に使える形になるまで引き直す。 */
function build() {
    let fallback = null;
    for (let i = 0; i < 80; i++) {
        const { tiles } = randomHand14({ minShanten: 0, maxShanten: 2 });
        const rows = analyzeDiscards(tiles);
        const minS = rows[0].shanten;
        const pool = rows.filter(r => r.shanten === minS);
        if (pool.length < 2) continue;
        const best = pool[0];
        if (best.total === 0) continue;

        const others = pool.slice(1);
        // 最善が単独であること（同点だと正解が一意に決まらない）
        if (others[0].total === best.total) { fallback = fallback || { tiles, rows, pool, best, minS }; continue; }

        const picked = [best, ...shuffle(others).slice(0, MAX_CHOICES - 1)];
        return {
            tiles, rows, pool, best, minS,
            choices: picked.sort(() => Math.random() - 0.5),
        };
    }
    // どうしても作れなければ同点ありの形で妥協する（正解は先頭の1枚）
    const f = fallback ?? (() => {
        const { tiles } = randomHand14({ minShanten: 0, maxShanten: 3 });
        const rows = analyzeDiscards(tiles);
        const minS = rows[0].shanten;
        return { tiles, rows, pool: rows.filter(r => r.shanten === minS), best: rows[0], minS };
    })();
    const others = f.pool.slice(1);
    return { ...f, choices: [f.best, ...shuffle(others).slice(0, MAX_CHOICES - 1)].sort(() => Math.random() - 0.5) };
}

function explain(rows, pool, best, minS) {
    const box = el('div', { class: 'ex' });

    box.append(el('p', { class: 'ex__head' },
        el('span', {}, '正解は '), tileRow([best.discard]),
        el('span', {}, ` ${tileName(best.discard)}切り。受け入れ ${best.total}枚（${
            best.ukeire.length}種）で、${minS === 0 ? 'テンパイ' : `${minS}シャンテン`}を保ちつつ最も広い。`)));

    box.append(el('p', { class: 'ex__label' },
        `打牌ごとの受け入れ（${minS === 0 ? 'テンパイ' : `${minS}シャンテン`}を保てる打牌）`));

    const list = el('ul', { class: 'exlist' });
    for (const r of pool.slice(0, 6)) {
        list.append(el('li', {
            class: 'exrow' + (r === best ? ' is-best' : ''),
        },
            tileRow([r.discard]),
            el('span', { class: 'exrow__sub' },
                r.ukeire.map(tileName).join('・') || '受け入れなし'),
            el('span', { class: 'exrow__n' }, `${r.total}枚`)));
    }
    box.append(list);

    // シャンテン数が戻る打牌も参考として1行だけ添える
    const worse = rows.find(r => r.shanten > minS);
    if (worse) {
        box.append(el('p', { class: 'ex__note' },
            `参考: ${tileName(worse.discard)}切りは ${worse.shanten}シャンテンに戻る（受け入れ ${worse.total}枚）。`));
    }

    box.append(el('p', { class: 'ex__note' },
        '※ ここでは受け入れ枚数だけを比べています。実戦では打点・巡目・安全度も判断材料になります。'));

    return box;
}

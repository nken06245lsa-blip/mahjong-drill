/*
 *  カテゴリ(3) 点数計算・符計算
 *
 *  和了形をランダムに生成し、条件（場風・自風・自摸/ロン・ドラ表示牌）を提示して
 *  「点数」または「符」を答えさせる。正解は必ずライブラリの hule() の返り値。
 */
import { score, decompose, plausibleScores, nearbyChoices, tileName, pick, shuffle }
    from '../mahjong.js';
import { randomWinningHand } from '../generate.js';
import { tileRow, mianziTiles } from '../tiles.js';
import { el } from '../ui.js';

export const meta = {
    id: 'score',
    title: '点数計算・符計算',
    subtitle: '和了形から符・翻・点数を出す',
    tile: 'z7',
    tagTitle: '問われ方別',
};

export const tagLabel = tag => ({ defen: '点数', fu: '符' }[tag] || tag);

const WINDS = ['東', '南', '西', '北'];
const FU_CHOICES = [20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110];

export function generate() {
    const cond = randomCondition();
    let made = randomWinningHand(score, cond);
    if (!made) {                                    // 念のためのフォールバック
        made = randomWinningHand(score, { ...cond, baopai: [] });
    }
    const { tiles, winTile, result } = made;

    // 役満は符が出ない（fu が undefined）ので必ず点数を問う
    const askFu = result.fu != null && Math.random() < 0.4;

    return askFu ? fuQuestion(tiles, winTile, cond, result)
                 : defenQuestion(tiles, winTile, cond, result);
}

function randomCondition() {
    const dealer = Math.random() < 0.35;
    const cond = {
        dealer,
        tsumo: Math.random() < 0.45,
        zhuangfeng: Math.random() < 0.7 ? 0 : 1,
        menfeng: dealer ? 0 : pick([1, 2, 3]),
        baopai: Math.random() < 0.55 ? [randomIndicator()] : [],
    };
    return cond;
}

function randomIndicator() {
    const s = pick(['m', 'p', 's', 'z']);
    return s === 'z' ? 'z' + (1 + Math.floor(Math.random() * 7))
                     : s + (1 + Math.floor(Math.random() * 9));
}

/* --- 点数を問う ------------------------------------------------------ */

function defenQuestion(tiles, winTile, cond, r) {
    const all = plausibleScores(cond);
    const wrong = nearbyChoices(all, r.defen, 3);
    const values = shuffle([r.defen, ...wrong]);

    return {
        hand: tiles,
        handNote: '和了形',
        prompt: `${cond.tsumo ? 'ツモ' : 'ロン'}和了。この手の${
            cond.dealer ? '親' : '子'}の和了点は？`,
        aside: conditionEl(cond, winTile),
        choices: values.map(v => ({ value: v, label: `${v.toLocaleString()}点` })),
        correct: [r.defen],
        multi: false,
        tags: ['defen'],
        explain: () => explain(tiles, winTile, cond, r),
    };
}

/* --- 符を問う -------------------------------------------------------- */

function fuQuestion(tiles, winTile, cond, r) {
    const wrong = nearbyChoices(FU_CHOICES, r.fu, 3);
    const values = shuffle([r.fu, ...wrong]);

    return {
        hand: tiles,
        handNote: '和了形',
        prompt: `${cond.tsumo ? 'ツモ' : 'ロン'}和了。この手の符は？`,
        aside: conditionEl(cond, winTile),
        choices: values.map(v => ({ value: v, label: `${v}符` })),
        correct: [r.fu],
        multi: false,
        tags: ['fu'],
        explain: () => explain(tiles, winTile, cond, r),
    };
}

/* --- 条件の表示 ------------------------------------------------------ */

function conditionEl(cond, winTile) {
    const box = el('div', { class: 'cond' });
    const item = (k, v) => el('span', { class: 'cond__i' },
        el('small', {}, k), el('span', { class: 'cond__v' }, v));

    box.append(item('場風', WINDS[cond.zhuangfeng]));
    box.append(item('自風', WINDS[cond.menfeng] + (cond.dealer ? '（親）' : '（子）')));
    box.append(item('和了', cond.tsumo ? 'ツモ' : 'ロン（上家から）'));

    const wt = el('span', { class: 'cond__i' },
        el('small', {}, '和了牌'), el('span', { class: 'cond__tiles' }, tileRow([winTile])));
    box.append(wt);

    if (cond.baopai.length) {
        box.append(el('span', { class: 'cond__i' },
            el('small', {}, 'ドラ表示牌'),
            el('span', { class: 'cond__tiles' }, tileRow(cond.baopai))));
    } else {
        box.append(item('ドラ', 'なし'));
    }
    box.append(item('副露', 'なし'));
    box.append(item('リーチ', 'なし'));
    return box;
}

/* --- 解説 ------------------------------------------------------------ */

function explain(tiles, winTile, cond, r) {
    const box = el('div', { class: 'ex' });

    const head = r.damanguan
        ? `役満（${r.damanguan}倍）で ${r.defen.toLocaleString()}点。`
        : `${r.fu}符 ${r.fanshu}飜 → ${r.defen.toLocaleString()}点。`;
    box.append(el('p', { class: 'ex__head' }, head));

    box.append(el('p', { class: 'ex__label' }, '成立している役'));
    const list = el('ul', { class: 'exlist' });
    for (const h of r.hupai) {
        list.append(el('li', { class: 'exrow exrow--yaku' },
            el('span', { class: 'exrow__yaku' }, h.name),
            el('span', {}, ''),
            el('span', { class: 'exrow__n' },
                typeof h.fanshu === 'number' ? `${h.fanshu}飜`
                                             : '役満'.repeat(h.fanshu.length))));
    }
    box.append(list);

    const forms = decompose(tiles, winTile, cond.tsumo);
    if (forms.length) {
        box.append(el('p', { class: 'ex__label' }, '面子の構成'));
        for (const f of forms.slice(0, 2)) {
            box.append(el('div', { class: 'ex__melds' },
                ...f.map(m => tileRow(mianziTiles(m)))));
        }
    }

    if (r.fu != null) {
        box.append(el('p', { class: 'ex__label' }, '符の内訳の考え方'));
        box.append(el('p', { class: 'ex__note' },
            r.fanshu != null && r.hupai.some(h => h.name === '七対子')
                ? '七対子は一律25符。'
                : '副底20符 ＋ 待ちの形（嵌張・辺張・単騎は2符、両面・シャンポンは0符）'
                + ' ＋ 面子（明刻2符/暗刻4符、幺九牌はその倍、槓子はさらに4倍）'
                + ' ＋ 雀頭（役牌は2符）'
                + `${cond.tsumo ? ' ＋ ツモ2符' : ' ＋ 門前ロン10符'}`
                + ' を合計し、1の位を切り上げます。'));
    }

    if (r.fenpei) {
        const me = cond.menfeng;
        box.append(el('p', { class: 'ex__label' }, '点棒の移動'));
        box.append(el('p', { class: 'ex__note' },
            r.fenpei.map((v, i) => `${WINDS[i]}${i === me ? '(自分)' : ''} ${v > 0 ? '+' : ''}${v}`)
                    .join(' / ')));
    }

    return box;
}

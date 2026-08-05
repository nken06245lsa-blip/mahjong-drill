/*
 *  小さなDOMヘルパ
 */

/** el('div', { class:'x' }, child, 'text') */
export function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') node.className = v;
        else if (k === 'html') node.innerHTML = v;
        else if (k.startsWith('on') && typeof v === 'function') {
            node.addEventListener(k.slice(2).toLowerCase(), v);
        } else if (k === 'dataset') {
            Object.assign(node.dataset, v);
        } else if (v === true) node.setAttribute(k, '');
        else node.setAttribute(k, v);
    }
    append(node, children);
    return node;
}

function append(node, children) {
    for (const c of children) {
        if (c == null || c === false) continue;
        if (Array.isArray(c)) append(node, c);
        else node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
}

export function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
    return node;
}

/* 苦手分野の表示ラベル ------------------------------------------------ */

export function tagLabelShanten(tag) {
    return tag === '0' ? 'テンパイ' : `${tag}シャンテン`;
}

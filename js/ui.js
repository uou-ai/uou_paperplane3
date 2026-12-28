// 화면 조각과 그래프. 그래프는 모두 HTML/SVG이고 마우스를 올리거나 키보드로 옮기면 값을 보여 준다.
export const $ = s => document.querySelector(s);
export const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const N = n => Number(n).toLocaleString('ko-KR');
export const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 ? a : b); }; // 받침이 있으면 a, 없으면 b를 붙인다
export const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
let tm; export const say = t => { const m = $('#msg'); m.textContent = t; m.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => m.classList.remove('on'), 3200); };
// 가운데에 뜨는 알림창. 신고와 승인처럼 꼭 알아야 할 결과에 쓴다. 「확인」이나 Enter, Esc로 닫는다.
export function pop(title, lines = []) {
  $('#pop')?.remove(); const d = document.createElement('dialog'); d.id = 'pop'; d.setAttribute('aria-labelledby', 'popt');
  d.innerHTML = `<form method="dialog"><h2 id="popt">${E(title)}</h2>${lines.filter(Boolean).map(t => `<p>${E(t)}</p>`).join('')}<button class="go" autofocus>확인</button></form>`;
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
}
export const PLANE = '<svg class="plane" viewBox="0 0 32 32" aria-hidden="true"><path d="M2 15 30 3 21 29 14 19z" fill="currentColor"/><path d="M14 19 30 3 12 17v9z" fill="currentColor" opacity=".55"/></svg>';

export const table = (cap, head, rows) => `<details class="tbl"><summary>표로 보기</summary><button type="button" class="csv" data-csv>엑셀로 받기</button><table class="t"><caption>${E(cap)}</caption><thead><tr>${head.map(h => `<th>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${i ? ' class="num"' : ''}>${E(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;
const hidden = h => h ? `<p class="s">5명 미만이라 숨긴 인원 ${N(h)}명은 빼고 그렸습니다.</p>` : '';
export const box = (title, body, cls = '', note = '', end = '') => `<section class="box ${cls}"><h3>${title}</h3>${note ? `<p class="s">${note}</p>` : ''}${body}${end}</section>`;

// 가로 막대. pick을 주면 막대를 눌러 고를 수 있다.
export function bars(part, total, { pick = '', on = '', max = 99, unit = '명', cap = '', share = true } = {}) {
  const [l, hid] = part || [[]]; if (!l.length) return '<p class="empty">5명 이상 모인 항목이 없어 보여 줄 수 없습니다.</p>';
  const off = n => /알 수 없/.test(n), none = total - (hid || 0) - l.reduce((a, x) => a + x[1], 0), top = Math.max(...l.map(x => x[1])), show = [...l.filter(x => !off(x[0])), ...l.filter(x => off(x[0]))].slice(0, max), more = l.length - show.length; // 알 수 없는 것은 많아도 맨 끝에 흐리게
  return `<ul class="bars">${show.map(([n, v]) => { const inner = `<span class="bn">${E(n)}</span><span class="bt"><i ${off(n) ? 'class="etc" ' : ''}style="width:${Math.max(1, v / top * 100)}%"></i></span><span class="bv">${N(v)}${unit}</span>`, tip = `${n}: ${N(v)}${unit}${share ? ` (${pct(v, total)}%)` : ''}`;
    return `<li>${pick ? `<button type="button" class="bar" data-${pick}="${E(n)}" aria-pressed="${n === on}" data-tip="${E(tip)}">${inner}</button>` : `<div class="bar" tabindex="0" data-tip="${E(tip)}">${inner}</div>`}</li>`; }).join('')}</ul>${more > 0 ? `<p class="s">나머지 ${more}개는 표에서 볼 수 있습니다.</p>` : ''}${none >= .5 ? `<p class="s">미정이거나 기록이 없는 ${N(none)}${unit}은 뺐습니다.</p>` : ''}${hidden(hid)}${table(cap, ['이름', '값', ...(share ? ['비율'] : [])], l.map(([n, v]) => [n, N(v) + unit, ...(share ? [pct(v, total) + '%'] : [])]))}`;
}
export function columns(part, { cap = '', unit = '명' } = {}) {
  const l = [...(part?.[0] || [])].sort((a, b) => a[0] < b[0] ? -1 : 1); if (!l.length) return '<p class="empty">5명 이상 모인 항목이 없어 보여 줄 수 없습니다.</p>'; const top = Math.max(...l.map(x => x[1]));
  return `<div class="cols">${l.map(([n, v]) => `<div tabindex="0" data-tip="${E(`${n}: ${N(v)}${unit}`)}"><b>${N(v)}</b><i style="height:${Math.max(2, v / top * 110)}px"></i><span>${E(n)}</span></div>`).join('')}</div>${hidden(part[1])}${table(cap, ['구분', '인원'], l.map(([n, v]) => [n, N(v)]))}`;
}

// 펼친 표를 엑셀에서 열리는 파일(CSV)로 내려받는다.
export const csv = rows => '\ufeff' + rows.map(r => r.map(c => { const s = String(c).replace(/^[=+@-](?!\d)/, "'$&"); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');
document.addEventListener('click', e => { const t = e.target.closest?.('[data-csv]')?.parentElement.querySelector('table'); if (!t) return; const a = document.createElement('a'), u = URL.createObjectURL(new Blob([csv([...t.rows].map(r => [...r.cells].map(c => c.textContent)))], { type: 'text/csv' })); a.href = u; a.download = `종이비행기_${t.caption?.textContent || '통계'}.csv`.replace(/[\\/:*?"<>|]/g, ' '); a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); });

const tip = $('#tip'); let cur = null;
const show = (el, x, y) => { cur = el; tip.textContent = el.dataset.tip; tip.hidden = false; const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px'; tip.style.top = (y - h - 14 < 6 ? y + 18 : y - h - 14) + 'px'; };
const hide = () => { cur = null; tip.hidden = true; };
document.addEventListener('pointermove', e => { const el = e.target.closest?.('[data-tip]'); el ? show(el, e.clientX, e.clientY) : cur && hide(); });
document.addEventListener('focusin', e => { const el = e.target.closest?.('[data-tip]'); if (el?.matches(':focus-visible')) { const r = el.getBoundingClientRect(); show(el, r.left + r.width / 2, r.top); } });
document.addEventListener('focusout', hide); addEventListener('scroll', hide, true);

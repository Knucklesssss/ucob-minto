// 座標：場中為原點，X 向東，Y 向南，單位是遊戲內的距離；場地半徑 21。
// 角度：正南為 0，順時針增加（90 西、180 北、270 東）。
const ROLES = ['MT', 'ST', 'H1', 'H2', 'H3', 'D1', 'D2', 'D3'];
const kind = role => ({ M: 'tank', S: 'tank', H: 'heal', D: 'dps' })[role[0]];
// 攻略兩處的 B 標畫得不一樣，這裡用影片的遊戲畫面量出來的位置
const MARKS = { A: [0, -7.7], B: [17.6, -8.2], C: [-6.8, 17.7], 1: [-8.4, -4.5], 2: [8.8, -4.4], 3: [0, 9.9], 4: [0, 0] };
const [M1, M2, M3] = [MARKS[1], MARKS[2], MARKS[3]];
const polar = (r, deg) => [-r * Math.sin(deg * Math.PI / 180), r * Math.cos(deg * Math.PI / 180)];
const spots = o => Object.entries(o).map(([role, at]) => [...at, role]);
const scaled = (o, k) => spots(o).map(([x, y, r]) => [x * k, y * k, r]);
const group = (x, y, label, roles = '') => [x, y, label, roles];
// 站在場邊的王
const rim = (deg, label) => [...polar(21, deg), label];
const [S, SW, NW, N, NE, EAST] = [0, 45, 135, 180, 225, 270];
// 從拘束器沿場中的連線往外跑
const runOut = ([x, y], role) => { const d = Math.hypot(x, y), at = r => [x / d * r, y / d * r]; return { go: [...at(d + 2.4), ...at(16.2)], t: [...at(18.6), role] }; };
const outs = [runOut(M1, 'H1'), runOut(M2, 'MT'), runOut(M3, 'ST')];

const ringTowers = [0, 1, 3, 5, 8, 10, 13, 14].map(k => 180 + k * 22.5);
const towerOrder = ['H1', 'H3', 'D1', 'D2', 'D3', 'ST', 'MT', 'H2'];

// t 玩家、boss 王、link 拘束器、bad 危險圈、good 要站進去的圈（可加順序）、burned 燒過的地面、tower 塔、
// lane [x1,y1,x2,y2,寬]、cone [角度,半角]、arc [半徑,起,迄]、go 移動箭頭、marks:false 不畫場標
const MAPS = {
  marks: {},
  'p1-spread': { boss: [[...M1, '雙塔']], t: spots({ MT: [-11.8, -8.9], ST: [-4.7, -8.6], H1: [-12.1, 3.4], H2: [5.4, 10.1], D1: [-16.7, 0.4], D2: [1.2, -1], D3: [-5.1, 9.8], H3: [10.8, 3.2] }) },
  'p1-fire': { boss: [[...M1, '雙塔']], good: [[-1.2, 0.2, 4]], t: [[-10.4, -8.7, 'MT'], [-13.6, -4.5, 'ST'], [7.2, 12.5, 'H2'], group(-1.2, 0.2, '五人', 'H1 H3 D1 D2 D3')] },
  'p1-second': { boss: [[...M2, '雙塔']], link: [M1], arc: [[18.5, 19.7, 95]], t: [...spots({ MT: [11.6, -9.6], ST: [15.2, -4.4], H1: [-0.8, 1.8], D1: [3.8, -9.2], D2: [5.6, -0.4], D3: [3.3, 4], H3: [7.9, 4.2] }), [...polar(18.5, 19.7), 'H2']] },
  'p1-orb': { boss: [[...M2, '雙塔']], link: [M1], bad: [[...M1, 8]], go: [[-12.6, -4.5, -10.6, -4.5]], t: [group(-15.8, -4.5, '被點者', 'D1 D2 D3'), group(7, 5, '其他人', 'H1 H3'), [...polar(18.5, 165), 'H2'], [11.6, -9.6, 'MT'], [15.2, -4.4, 'ST']] },
  'p1-third': { boss: [[...M3, '雙塔']], link: [M1, M2], arc: [[18.5, 120, 190]], t: [...spots({ MT: [-3.35, 15.35], ST: [3.8, 14.5], H1: [11.9, 8], D1: [6.8, 6.6], D2: [-5.6, 6.4], D3: [-10, 5.4], H3: [-12, 9] }), [...polar(18.5, 120), 'H2']] },
  'p1-orbs': { boss: [[...M3, '雙塔']], link: [M1, M2], bad: [[...M1, 8], [...M2, 8]], go: [[-10.9, -9.2, -9.4, -6.5], [11.4, -9, 9.9, -6.4]], t: [group(-11.7, -10.8, '西側', 'D1 D2 D3'), group(12.2, -10.6, '東側', 'D1 D2 D3')] },
  'p2-knock': { boss: [[0, 0, '柱']], go: [[0, 10.8, 0, 19]], t: [group(0, 9, '全員', 'all')] },
  'p2-cones': { boss: [[0, 0, '柱']], marks: false, cone: [0, 45, 90, 135, 180, 225, 270, 315].map(d => [d, 11.25]), t: [[9, 22.5, 'MT'], [9, -22.5, 'ST'], [18, 22.5, 'H1'], [18, -22.5, 'H2'], [9, 67.5, 'D1'], [9, -67.5, 'D2'], [18, 67.5, 'D3'], [18, -67.5, 'H3']].map(([r, d, n]) => [...polar(r, d), n]), arc: [[14, 10, -14], [14, 80, 56], [14, -56, -80]] },
  'p2-base': { boss: [[0, -4, '奈爾']], t: [[0, -8.7, 'MT'], group(0, 0.8, '全員', 'ST H1 H2 H3 D1 D2 D3')] },
  'p2-bolt': { boss: [[0, -4, '奈爾']], bad: [[-5.6, -5.6, 5], [5.6, -5.6, 5]], t: [[0, -8.7, 'MT'], group(-5.6, -5.6, '左雷'), group(5.6, -5.6, '右雷'), group(0, 0.8, '其他人')] },
  'p2-white1': { good: [[...M3, 4, 1], [0, 0, 4, 2]], go: [[0, 6.4, 0, 3]] },
  'p2-white2': { good: [[0, 0, 4, 1], [0, -7.7, 4, 2], [7, -4.8, 4, 3]] },
  'p2-last': { good: [[0, 0, 4, 1], [0, -7.7, 4, 2], [7, -4.8, 4, 3]], bad: [[-7.5, 7, 5], [9, 5, 5]], t: [group(-7.5, 7, '左雷'), group(9, 5, '右雷')] },
  'p2-raven': { boss: [[0, -4, '奈爾']], t: spots({ MT: [0, 1], ST: [0, -9], H1: [-5, 1], H2: [5, 1], D1: [-5.1, -4], D2: [5.1, -4], D3: [-5, -9], H3: [5, -9] }) },
  'p2-round2': { boss: [[0, -4, '奈爾']], bad: [[-9, 2, 5], [9, 2, 5]], t: [group(0, -8.7, '火球'), group(-9, 2, '左雷'), group(9, 2, '右雷'), group(0, 1.4, '其他人')] },
  'p2-order': { marks: false, boss: [[180, '1'], [270, '1'], [0, '2'], [90, '3'], [135, '3']].map(([d, n]) => rim(d, n)), arc: [[14, 185, 500]] },
  'p2-dives': { boss: [[0, -4, '奈爾']], bad: [[...MARKS.B, 5], [14.2, -6.6, 5], [0, 13.9, 5], [-4.8, 16.5, 5]], go: [[4.6, 1.6, 15.9, -6.8], [2.4, 2.9, 2.4, 12.8], [0.6, 14.3, -4.9, 16.8]], t: [group(14.6, -12.3, '第一位'), group(-9.4, 13.4, '第二位'), group(0, 0.8, '其他人')] },
  'p3-march': { marks: false, boss: [rim(N, '巴哈'), [-11, -18.2, '王'], [11, -18.2, '王']], lane: [[0, -21, 0, 21, 12], [-11, -21, -11, 21, 8], [11, -21, 11, 21, 8]], t: scaled({ MT: [-0.86, -0.16], ST: [-0.86, 0.17], H1: [-0.77, -0.52], H2: [-0.75, 0.51], D1: [0.77, -0.52], D2: [0.86, -0.16], D3: [0.86, 0.17], H3: [0.75, 0.51] }, 21) },
  'p3-shaker': { marks: false, boss: [[0, 0, '巴哈']], good: [[11, 0, 4]], t: [[1.9, -18.3, 'H1'], [-19, 0, 'H2'], [2.1, 18.8, 'H3'], [-7.3, 0, 'MT'], [0, 6.3, 'ST'], group(11, 0, 'DPS', 'D1 D2 D3')], go: [[-17.6, -2.6, -2.2, -10.6], [0.6, -10, 8.8, -3.4]] },
  'p3-column': { marks: false, boss: [rim(N, '奈爾'), rim(EAST, '雙塔'), rim(SW, '巴哈')], bad: [[0, 0, 5], [0, -4.8, 5], [0, -9.4, 5], [0, -14, 5]], go: [[0, -1.8, 0, -15.6], [2, -17, 9, -14.4], [-2, -17, -9, -14.4]], t: [group(0, 0, '全員', 'all'), group(-12.6, -13.4, '補師', 'H1 H2 H3'), group(13, -13.4, '坦＋D', 'MT ST D1 D2 D3')] },
  'p3-towers': { marks: false, boss: [rim(N, '奈爾')], bad: [[0, 0, 5], [0, -4.8, 5], [0, -9.4, 5], [0, -14, 5]], tower: [[-10, -9], [-10, 3.5], [10, -9], [10, 3.5]], good: [[0, 9.8, 4]], t: [group(-10, -9, '補師', 'H1 H2 H3'), group(-10, 3.5, '補師', 'H1 H2 H3'), group(10, -9, 'DPS', 'D1 D2 D3'), group(10, 3.5, '坦克', 'MT ST'), group(0, 9.8, '被點四人')] },
  'p3-close': { marks: false, link: [M1, M2, M3], boss: [[0, 13, '奈爾']], t: spots({ MT: [-3, 1.3], ST: [3, 1.3], H1: [0, 9.2], H2: [0, 5.2], D1: [-5.4, 5.5], D2: [5.4, 5.5], D3: [-5, 10], H3: [5, 10] }) },
  'p3-wide': { marks: false, link: [M1, M2, M3], boss: [[0, 13, '奈爾']], t: spots({ MT: M1, ST: M2, H1: [0, 9.3], H2: [0, 3.9], D1: [-7.7, 3.9], D2: [6.7, 4], D3: [-7.6, 14.5], H3: [7, 14.9] }) },
  'p3-nael-mid': { marks: false, boss: [rim(N, '奈爾'), rim(NW, '王'), rim(NE, '王')], t: scaled({ MT: [-0.91, -0.2], ST: [-0.9, 0.19], H1: [0.2, -0.83], H2: [-0.2, -0.83], D1: [0.91, 0.22], D2: [0.2, 0.87], D3: [-0.18, 0.87], H3: [0.91, -0.17] }, 21) },
  'p3-nael-west': { marks: false, boss: [rim(NW, '奈爾'), rim(N, '王'), rim(NE, '王')], t: scaled({ MT: [-0.88, -0.16], ST: [-0.88, 0.15], H1: [-0.44, -0.74], H2: [-0.8, -0.44], D1: [0.89, 0.14], D2: [0.76, 0.44], D3: [0.52, 0.7], H3: [0.88, -0.15] }, 21) },
  'p3-nael-east': { marks: false, boss: [rim(NE, '奈爾'), rim(N, '王'), rim(NW, '王')], t: scaled({ MT: [-0.89, -0.18], ST: [-0.89, 0.12], H1: [0.8, -0.44], H2: [0.44, -0.74], D1: [0.92, 0.15], D2: [-0.55, 0.69], D3: [-0.78, 0.43], H3: [0.92, -0.15] }, 21) },
  'p3-ring': { marks: false, boss: [[0, -22.3, '奈爾']], tower: ringTowers.map(d => polar(18, d)), go: ringTowers.map(d => [...polar(10.9, d), ...polar(14.8, d)]), t: ringTowers.map((d, i) => [...polar(i === 1 ? 9.4 : 9, i === 1 ? d + 6 : d), towerOrder[i]]) },
  'p3-v': { link: [M1, M2, M3], boss: [[0, 0, '雙塔']], t: spots({ H1: [-6.9, -0.7], MT: [-5.4, 2.6], ST: [-3.9, 5.9], H2: [-2.4, 9.4], D1: [7.2, -0.7], D2: [5.8, 2.6], D3: [4.4, 5.9], H3: [2.8, 9.4] }) },
  'p3-fill': { link: [M1, M2, M3], boss: [[0, 0, '雙塔']], go: outs.map(o => o.go), t: [...outs.map(o => o.t), ...spots({ H2: M1, D1: M2, H3: M3, D2: [9.75, -13.9], D3: [15, 8] })] },
  'p3-shake1': { boss: [[0, 0, '巴哈']], t: [...[[-18, 3.5], [-13.5, -13], [13.5, -13], [18, 3.5]].map(at => group(...at, '一人')), group(0, 9.9, '第二輪四人')] },
  'p3-shake2': { boss: [[0, 0, '巴哈']], t: [...[[-18, -3.3], [-13.5, 13], [13.5, 13], [18, -3.3]].map(at => group(...at, '一人')), group(0, -7.7, '第一輪四人')] },
  'p3-run-card': { marks: false, boss: [rim(N, '巴哈')], arc: [[17, 0, -205]], t: [group(0, 17, '起跑', 'all')] },
  'p3-run-diag': { marks: false, boss: [rim(NW, '巴哈')], arc: [[17, 315, 520]], t: [group(...polar(17, 315), '起跑', 'all')] },
  'p3-run-nael': { marks: false, boss: [rim(N, '巴哈'), rim(S, '奈爾')], arc: [[17, -45, -205]], t: [group(...polar(17, -45), '起跑', 'all')] },
  'p3-lb': { marks: false, boss: [rim(EAST, '雙塔')], tower: [0, 45, 135, 180].map(d => polar(10.75, d)), arc: [[18, 250, 294]], t: [group(...polar(18, 247), '引導'), ...[0, 45, 135, 180].map(d => group(...polar(10.75, d), '踩塔'))] },
  'p4-start': { link: [M1, M2, M3], boss: [[-3.8, -19.8, '雙塔'], [3.8, -19.8, '奈爾']], t: spots({ ST: [-3.8, -15.6], MT: [3.8, -15.6], H1: [-15, 1], H2: [6.4, 7.9], D1: [-8.3, -10], D2: [7.4, -9.9], D3: [-6.7, 7.4], H3: [15.4, 2] }) },
  'p4-orbs': { link: [M1, M2, M3], boss: [[-1.8, -12.2, '雙塔'], [3.2, -15.9, '奈爾']], arc: [[18.5, -75, -4]], go: [[-0.6, 17.6, -8.2, 12]], t: [...spots({ D1: M1, D2: M2, D3: [-4.6, 11], ST: [-3.2, -15.8], MT: [3, -19.6] }), group(1.8, 2.2, '補師', 'H1 H3'), [-10.4, 10.2, 'H2']] },
  'p4-dynamo': { link: [M1, M2, M3], boss: [[1, -15.6, '奈爾']], good: [[1, -15.6, 6]], t: [group(1, -11.6, '近戰組', 'MT ST D1 D2'), [-18.6, 1.5, 'H1'], [14, 5, 'H2'], [-9.4, 5.7, 'D3'], [18.6, 1.5, 'H3']] },
  'p4-chariot': { link: [M1, M2, M3], boss: [[1, -15.6, '奈爾']], bad: [[1, -15.6, 8.55]], t: spots({ MT: [-3.9, -5.6], ST: [2.6, -5.6], H1: [-18, 0], H2: [13.9, 7.2], D1: [-9.8, -9.2], D2: [10.6, -7.6], D3: [-8.8, 5.9], H3: [18, 0] }) },
  'p4-spread': { link: [M1, M2, M3], boss: [[1, -15.6, '奈爾']], t: spots({ MT: [-2.6, -5.7], ST: [2.1, -5.7], H1: [0, 0.8], H2: [2.4, 5.1], D1: [-6.3, -2.3], D2: [5.8, -2.1], D3: [-2.4, 5.1], H3: [5.8, 2.1] }) },
  'p4-twister': { link: [M1, M2, M3], t: Object.entries({ MT: 157.5, ST: 202.5, H1: 67.5, H2: -22.5, D1: 112.5, D2: 247.5, D3: 22.5, H3: -67.5 }).map(([r, d]) => [...polar(9, d), r]), go: [157.5, 202.5, 67.5, -22.5, 112.5, 247.5, 22.5, -67.5].map(d => [...polar(11.4, d), ...polar(16.5, d)]) },
  'p5-stack': { boss: [[0, -3.4, '金巴哈']], good: [[0, 0.8, 4]], t: [group(0, 0.8, '全員', 'all')] },
  'p5-akh': { boss: [[0, -2, '金巴哈']], bad: [[0, -7.2, 4]], t: [group(0, -7.2, '坦克', 'MT ST'), group(0, 3, '其他人', 'H1 H2 H3 D1 D2 D3')] },
  'p5-exa1': { marks: false, bad: [[-4, -20, 6], [12, -20, 6]], go: [[-4, -12, -4, 16], [12, -12, 12, 13]], t: [group(3.2, -15, '全員', 'all')] },
  'p5-exa2': { marks: false, burned: [[-4, -20, 6], [-4, -12, 6]], bad: [[-4, -4, 6], [12, -4, 6], [-12, -20, 6], [4, -20, 6]], go: [[4, -14.6, -0.2, -14.6]], t: [group(-4, -14.6, '全員', 'all')] },
};

// 名牌的寬度，中文字比英數寬
const width = label => ROLES.includes(label) ? 4.2 : Math.max(3.8, [...label].reduce((s, c) => s + (c.charCodeAt(0) > 255 ? 1.95 : 1.3), 1.4));
const HEIGHT = 3.1;

function svg(id, title) {
  const m = MAPS[id], n = v => +v.toFixed(2), out = [];
  const circle = (x, y, r, cls) => `<circle class="${cls}" cx="${n(x)}" cy="${n(y)}" r="${r}"/>`;
  const text = (x, y, s) => `<text x="${n(x)}" y="${n(y)}">${s}</text>`;
  const at = (r, d) => polar(r, d).map(n).join(' ');
  out.push(circle(0, 0, 21, 'floor'), '<path class="axis" d="M0-21V21M-21 0H21"/>');
  // 範圍超出場地的部分不畫
  out.push('<g clip-path="url(#arena)">');
  (m.cone || []).forEach(([d, half]) => out.push(`<path class="bad" d="M0 0L${at(21, d - half)}A21 21 0 0 1 ${at(21, d + half)}Z"/>`));
  (m.lane || []).forEach(([a, b, c, d, w]) => out.push(`<path class="lane" stroke-width="${w}" d="M${a} ${b}L${c} ${d}"/>`));
  (m.burned || []).forEach(c => out.push(circle(...c, 'burned')));
  (m.bad || []).forEach(c => out.push(circle(...c, 'bad')));
  (m.good || []).forEach(([x, y, r]) => out.push(circle(x, y, r, 'good')));
  out.push('</g>');
  (m.link || []).forEach(([x, y]) => out.push(circle(x, y, 2, 'link')));
  (m.tower || []).forEach(([x, y]) => out.push(circle(x, y, 3, 'tower')));
  if (m.marks !== false) Object.entries(MARKS).forEach(([k, [x, y]]) => out.push(`<g class="mark">${/\d/.test(k) ? `<rect x="${n(x - 1.45)}" y="${n(y - 1.45)}" width="2.9" height="2.9"/>` : circle(x, y, 1.55, '')}${text(x, y, k)}</g>`));
  (m.good || []).forEach(([x, y, , order]) => order && out.push(`<g class="order">${circle(x - 2.5, y + 2, 1.3, '')}${text(x - 2.5, y + 2, order)}</g>`));
  (m.arc || []).forEach(([r, a, b]) => out.push(`<path class="go" marker-end="url(#tip)" d="M${at(r, a)}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${at(r, b)}"/>`));
  (m.go || []).forEach(([a, b, c, d]) => out.push(`<path class="go" marker-end="url(#tip)" d="M${n(a)} ${n(b)}L${n(c)} ${n(d)}"/>`));
  const pill = (x, y, label, cls, roles) => {
    const w = width(label);
    return `<g class="${cls}" data-roles="${roles}"><rect x="${n(x - w / 2)}" y="${n(y - HEIGHT / 2)}" width="${n(w)}" height="${HEIGHT}" rx="${HEIGHT / 2}"/>${text(x, y, label)}</g>`;
  };
  (m.boss || []).forEach(([x, y, label]) => out.push(pill(x, y, label, 'boss', '')));
  (m.t || []).forEach(([x, y, label, roles]) => out.push(ROLES.includes(label)
    ? pill(x, y, label, `who ${kind(label)}`, label)
    : pill(x, y, label, 'who', roles === 'all' ? ROLES.join(' ') : roles)));
  return `<svg viewBox="-24 -24 48 48" role="img" aria-label="${title}">${out.join('')}</svg>`;
}

if (typeof document === 'undefined') {
  // 自我檢查：node maps.js
  const assert = require('assert'), html = require('fs').readFileSync(__dirname + '/index.html', 'utf8');
  const all = (text, re) => [...text.matchAll(re)].map(m => m[1]);
  const used = all(html, /data-map="([^"]+)"/g);
  assert.deepEqual([...used].sort(), Object.keys(MAPS).sort(), '頁面用到的圖和這裡定義的要一致');
  for (const [id, m] of Object.entries(MAPS)) {
    assert(!/NaN|undefined/.test(svg(id, id)), id);
    for (const [x, y, who] of m.t || []) assert(Math.hypot(x, y) <= 21, `${id}：${who} 站到場外`);
    const roles = (m.t || []).map(t => t[2]).filter(r => ROLES.includes(r));
    assert.equal(new Set(roles).size, roles.length, `${id}：職能重複`);
    const pills = [...(m.boss || []), ...(m.t || [])];
    pills.forEach(([x, y, a], i) => pills.slice(i + 1).forEach(([u, v, b]) => {
      const over = Math.min((width(a) + width(b)) / 2 - Math.abs(x - u), HEIGHT - Math.abs(y - v));
      assert(over < 0.6, `${id}：「${a}」和「${b}」疊在一起`);
    }));
  }
  const ids = new Set(all(html, / id="([^"]+)"/g));
  for (const link of all(html, /href="#([^"]+)"/g)) assert(ids.has(link), `#${link} 不存在`);
  // 不管選哪個職能，每段都要剛好有一行說明
  for (const list of all(html, /<ul class="you[^>]*>([\s\S]*?)<\/ul>/g))
    assert.deepEqual(all(list, /data-r="([^"]*)"/g).join(' ').split(' ').sort(), [...ROLES].sort(), `分工沒有剛好涵蓋八個職能：${list.trim().slice(0, 60)}`);
  // 標題字型只下載用到的字
  const font = decodeURIComponent(html.match(/Noto\+Serif\+TC[^"]*text=([^"&]+)/)[1]);
  for (const c of all(html, /(?:<h1>|phase-head[^>]*>\s*<h2>)(.*?)<\/h[12]>/g).join('').replace(/<[^>]+>|\s/g, ''))
    assert(font.includes(c), `標題字型少了「${c}」`);
  console.log(`${used.length} 張圖都正常`);
} else {
  document.querySelectorAll('[data-map]').forEach(f => f.insertAdjacentHTML('beforeend', svg(f.dataset.map, f.textContent.trim())));
  // 分工表用和圖上一樣的名牌
  document.querySelectorAll('.you li').forEach(li => {
    const roles = li.dataset.r.split(' ');
    if (roles.length <= 4) li.firstElementChild.innerHTML = roles.map(r => `<i class="${kind(r)}">${r}</i>`).join(' ');
  });

  const buttons = [...document.querySelectorAll('.roles button')];
  const pick = role => {
    buttons.forEach(b => b.setAttribute('aria-pressed', b.value === role));
    document.querySelectorAll('[data-r]').forEach(e => {
      e.classList.toggle('mine', !!role && e.dataset.r.split(' ').includes(role));
      e.dataset.me = role;
    });
    document.querySelectorAll('figure svg').forEach(s => {
      s.querySelectorAll('.who').forEach(g => {
        const mine = !!role && g.dataset.roles.split(' ').includes(role);
        g.classList.toggle('mine', mine);
        if (mine) s.append(g); // 移到最上層，不被別人蓋住
      });
      s.classList.toggle('found', !!s.querySelector('.mine'));
    });
    try { role ? localStorage.setItem('ucob-role', role) : localStorage.removeItem('ucob-role'); } catch { /* 無痕模式不記住也沒關係 */ }
  };
  buttons.forEach(b => b.addEventListener('click', () => pick(b.getAttribute('aria-pressed') === 'true' ? '' : b.value)));
  let saved = '';
  try { saved = localStorage.getItem('ucob-role') || ''; } catch { /* 同上 */ }
  pick(ROLES.includes(saved) ? saved : '');

  // 說明或圖比畫面高時，捲到底才固定，底部才不會被切掉
  const pin = new ResizeObserver(entries => entries.forEach(({ target: e }) => { e.style.top = `min(1.5rem, 100vh - ${e.offsetHeight}px - 1.5rem)`; }));
  document.querySelectorAll('.say, .show').forEach(e => pin.observe(e));

  // 導覽標出目前讀到的段落
  const links = new Map([...document.querySelectorAll('nav a')].map(a => [a.hash.slice(1), a]));
  const watch = new IntersectionObserver(entries => entries.filter(e => e.isIntersecting).forEach(e => {
    links.forEach(a => a.removeAttribute('aria-current'));
    const link = links.get(e.target.id);
    link.setAttribute('aria-current', 'location');
    // 導覽比畫面長時跟著捲，寬螢幕捲左欄，窄螢幕捲第二排
    const box = link.offsetParent;
    if (box) box.scrollTo(link.offsetLeft - 80, link.offsetTop - box.clientHeight / 2);
  }), { rootMargin: '-25% 0px -70% 0px' });
  links.forEach((_, id) => watch.observe(document.getElementById(id)));
}

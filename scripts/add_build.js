// 새 빌드 하나를 사이트에 추가하는 스크립트.
// 사용: node scripts/add_build.js new_build.json [../bomnalnote/index.html]
// new_build.json 형식:
// {"id":"z-1hatch-muta","r":"Z","vs":["Z"],"d":3,"st":["har"],"sup":["9","12",...],
//  "tx":{"ko":{"n","sum","steps":[...],"pros":[3],"cons":[3],"tip","when"}, "en":{...}, "zh-CN", "zh-TW", "ru", "de", "fr", "pl", "es", "pt", "vi"}}
// - steps 개수는 sup 개수와 같아야 합니다.
// - 같은 종족 빌드들 바로 뒤에 끼워 넣고, 빌드 수가 적힌 문구(사이트 설명, 소개, 메인 카드)도 함께 고칩니다.
// - 끝나면 node scripts/build.js 로 상세 페이지와 사이트맵을 다시 만드세요.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const LANGS = ['en', 'zh-CN', 'zh-TW', 'ru', 'de', 'fr', 'pl', 'es', 'pt', 'vi'];
const nb = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const mainPath = process.argv[3];

const fail = m => { console.error('오류: ' + m); process.exit(1); };
['id', 'r', 'vs', 'd', 'st', 'sup', 'tx'].forEach(k => nb[k] === undefined && fail(k + ' 없음'));
if (!/^[tzp]-[a-z0-9-]+$/.test(nb.id)) fail('id 형식은 t-/z-/p- 로 시작하는 소문자');
if (!['T', 'Z', 'P'].includes(nb.r)) fail('r 은 T/Z/P');
for (const l of ['ko', ...LANGS]) {
  const t = nb.tx[l]; if (!t) fail(l + ' 번역 없음');
  ['n', 'sum', 'steps', 'pros', 'cons', 'tip', 'when'].forEach(k => t[k] === undefined && fail(`${l}.${k} 없음`));
  if (t.steps.length !== nb.sup.length) fail(`${l} steps(${t.steps.length}) 와 sup(${nb.sup.length}) 개수가 다름`);
}

const idxPath = path.join(ROOT, 'index.html');
let h = fs.readFileSync(idxPath, 'utf8');
const span = (st, en) => { const a = h.indexOf(st), b = h.indexOf(en, a); if (a < 0 || b < 0) fail('표식 없음 ' + st); return [a + st.length - 1, b + 1]; };
let [a, b] = span('const B=[', '];\n');
const B = Function('return ' + h.slice(a, b))();
if (B.some(x => x.id === nb.id)) fail('이미 있는 id: ' + nb.id);
const oldTotal = B.length;
// 같은 종족의 마지막 빌드 뒤에 삽입
let pos = -1; B.forEach((x, i) => { if (x.r === nb.r) pos = i; });
pos = pos < 0 ? B.length : pos + 1;
const entry = { id: nb.id, r: nb.r, vs: nb.vs, d: nb.d, st: nb.st, sup: nb.sup };
B.splice(pos, 0, entry);
h = h.slice(0, a) + '[\n' + B.map(x => JSON.stringify(x).replace(/"(\w+)":/g, '$1:').replace(/"/g, "'")).join(',\n') + '\n]' + h.slice(b);
[a, b] = span('const KO={', '};\nconst LANGS');
const KO = Function('return ' + h.slice(a, b))();
KO.builds.splice(pos, 0, nb.tx.ko);
h = h.slice(0, a) + JSON.stringify(KO) + h.slice(b);
const newTotal = oldTotal + 1;
h = h.split(`${oldTotal}개 빌드`).join(`${newTotal}개 빌드`);
fs.writeFileSync(idxPath, h);

for (const l of LANGS) {
  const f = path.join(ROOT, 'lang', l + '.json'), d = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (d.builds.length !== oldTotal) fail(`${l}.json 빌드 수(${d.builds.length})가 index(${oldTotal})와 다름`);
  d.builds.splice(pos, 0, nb.tx[l]);
  fs.writeFileSync(f, JSON.stringify(d));
}

const ab = path.join(ROOT, 'about.html');
let s = fs.readFileSync(ab, 'utf8');
s = s.split(`${oldTotal}개 빌드`).join(`${newTotal}개 빌드`).split(`lays out ${oldTotal} build orders`).join(`lays out ${newTotal} build orders`);
fs.writeFileSync(ab, s);

if (mainPath) {
  let m = fs.readFileSync(mainPath, 'utf8');
  m = m.replace(/sc[DM]:'(?:[^'\\]|\\.)*'/g, x => x.replace(new RegExp(`(^|[^0-9])${oldTotal}(?![0-9])`, 'g'), `$1${newTotal}`));
  m = m.split(`빌드별 상세 페이지 ${oldTotal}개`).join(`빌드별 상세 페이지 ${newTotal}개`).split(`${oldTotal}개 빌드`).join(`${newTotal}개 빌드`);
  const cnt = r => String(B.filter(x => x.r === r).length).padStart(2, '0');
  m = m.replace(/<b>\d+<\/b><small>TERRAN/, `<b>${cnt('T')}</b><small>TERRAN`).replace(/<b>\d+<\/b><small>ZERG/, `<b>${cnt('Z')}</b><small>ZERG`).replace(/<b>\d+<\/b><small>PROTOSS/, `<b>${cnt('P')}</b><small>PROTOSS`);
  fs.writeFileSync(mainPath, m);
}
console.log(`추가 완료: ${nb.tx.ko.n} (${nb.id}) — 위치 ${pos}, 전체 ${oldTotal} → ${newTotal}`);

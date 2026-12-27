// 빌드 데이터(index.html 안의 B, KO)로 정적 콘텐츠를 만드는 스크립트.
// 실행: node scripts/build.js  (빌드 내용을 고친 뒤 다시 실행)
// 만드는 것: index.html의 정적 목록(검색엔진용), builds/*.html, sitemap.xml
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SITE = 'https://sc.bomnalnote.com/';
const idxPath = path.join(ROOT, 'index.html');
let html = fs.readFileSync(idxPath, 'utf8');

const grab = (start, end) => { const a = html.indexOf(start), b = html.indexOf(end, a); if (a < 0 || b < 0) throw new Error('marker ' + start); return html.slice(a + start.length - 1, b + 1); };
const B = Function('return ' + grab('const B=[', '];\n'))();
const KO = Function('return ' + grab('const KO={', '};\nconst LANGS'))();

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const R = { T: '테란', Z: '저그', P: '프로토스' }, D = ['', '쉬움', '보통', '어려움'];
const vsTxt = b => b.vs.map(v => 'vs ' + R[v]).join(' · ');
const stars = d => '★'.repeat(d) + '<i>' + '★'.repeat(3 - d) + '</i>';
const tags = b => `<span class="tag rc">${R[b.r]}</span><span class="tag">${vsTxt(b)}</span>${b.st.map(s => `<span class="tag">${KO.styles[s]}</span>`).join('')}<span class="tag stars">${stars(b.d)} ${D[b.d]}</span>`;
const steps = (b, t) => t.steps.map((s, j) => `<li><span class="s">${esc(b.sup[j] || '→')}</span><span class="tx">${esc(s)}</span></li>`).join('');
const ul = a => '<ul>' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>';

/* 1) index.html 정적 목록 */
const card = (b, i) => { const t = KO.builds[i]; return `<details class="card" data-r="${b.r}"><summary><h3>${esc(t.n)}</h3><span class="open">펼치기</span><p class="sum">${esc(t.sum)}</p><div class="tags">${tags(b)}</div></summary><div class="body"><div><p class="bh">빌드 순서</p><ol class="steps">${steps(b, t)}</ol></div><div><div class="pc"><div class="pro"><h4>장점</h4>${ul(t.pros)}</div><div class="con"><h4>단점</h4>${ul(t.cons)}</div></div><div class="box"><b>언제 쓰나요?</b> ${esc(t.when)}</div><div class="box"><b>초보 팁</b> ${esc(t.tip)}</div><a class="more" href="builds/${b.id}.html">자세히 보기 →</a></div></div></details>`; };
const put = (key, content) => { const re = new RegExp(`<!--SSR:${key}-->[\\s\\S]*?<!--/SSR:${key}-->`); if (!re.test(html)) throw new Error('slot ' + key); html = html.replace(re, `<!--SSR:${key}-->${content}<!--/SSR:${key}-->`); };
put('list', B.map(card).join('\n'));
put('terms', KO.gloss.map(g => `<div class="term"><b>${esc(g[0])}</b><span>${esc(g[1])}</span></div>`).join(''));
put('tips', KO.tips.map(g => `<div><h3>${esc(g[0])}</h3><p>${esc(g[1])}</p></div>`).join(''));
fs.writeFileSync(idxPath, html);

/* 2) 빌드별 페이지 */
const dir = path.join(ROOT, 'builds'); fs.mkdirSync(dir, { recursive: true });
const C = { T: '#4da3ff', Z: '#c35bff', P: '#ffc94a' };
const page = (b, i) => {
  const t = KO.builds[i], url = `${SITE}builds/${b.id}.html`;
  const title = `${t.n} 빌드 순서와 장단점 (${vsTxt(b)}) | 스타크래프트 빌드 도감`;
  const desc = `${R[b.r]} ${t.n}: ${t.sum} 인구수별 빌드 순서, 장점·단점, 초보 팁 정리.`.slice(0, 160);
  const related = B.map((x, k) => ({ x, k })).filter(o => o.k !== i && (o.x.r === b.r || o.x.vs.some(v => b.vs.includes(v)) && o.x.r === b.r)).slice(0, 4);
  const ld = [{ '@context': 'https://schema.org', '@type': 'Article', headline: `${t.n} 빌드 순서와 장단점`, description: t.sum, inLanguage: 'ko', mainEntityOfPage: url, image: SITE + 'og.png', author: { '@type': 'Organization', name: '스타크래프트 빌드 도감', url: SITE }, publisher: { '@type': 'Organization', name: '스타크래프트 빌드 도감', url: SITE } },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '빌드 도감', item: SITE }, { '@type': 'ListItem', position: 2, name: R[b.r], item: SITE }, { '@type': 'ListItem', position: 3, name: t.n, item: url }] }];
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#05080f">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%2312111b'/%3E%3Ccircle cx='22' cy='26' r='9' fill='%235fb0ff'/%3E%3Ccircle cx='42' cy='26' r='9' fill='%23d067e0'/%3E%3Ccircle cx='32' cy='44' r='9' fill='%23f2c150'/%3E%3C/svg%3E">
<meta property="og:type" content="article"><meta property="og:site_name" content="스타크래프트 빌드 도감">
<meta property="og:title" content="${esc(t.n)} 빌드 순서와 장단점"><meta property="og:description" content="${esc(t.sum)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}og.png"><meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=Noto+Sans+KR:wght@400;700;900&display=swap" rel="stylesheet">
<style>
:root{color-scheme:dark;--bg:#05080f;--panel:rgba(14,22,38,.85);--line:#1e3050;--line2:#2c4570;--ink:#e6eefc;--mut:#8ea3c4;--c:${C[b.r]};--good:#5ef2a8;--bad:#ff6b7f;--nf:"Orbitron","Noto Sans KR",sans-serif}
*{box-sizing:border-box;min-width:0}html{background:var(--bg)}
body{margin:0;color:var(--ink);font:16px/1.65 "Noto Sans KR",system-ui,sans-serif;overflow-x:clip;word-break:keep-all;overflow-wrap:anywhere;
background:radial-gradient(1px 1px at 12% 18%,#fff8 50%,transparent 51%),radial-gradient(1px 1px at 72% 9%,#fff6 50%,transparent 51%),radial-gradient(1.5px 1.5px at 38% 62%,#bfe0ff88 50%,transparent 51%),radial-gradient(1px 1px at 88% 44%,#fff7 50%,transparent 51%),radial-gradient(1px 1px at 22% 84%,#fff5 50%,transparent 51%),radial-gradient(1000px 500px at 85% -10%,color-mix(in srgb,var(--c) 22%,transparent),transparent 60%),var(--bg);
background-size:420px 420px,420px 420px,420px 420px,420px 420px,420px 420px,auto,auto;background-attachment:fixed}
a{color:var(--ink);text-underline-offset:3px}a:focus-visible{outline:2px solid var(--c);outline-offset:3px}
.wrap{max-width:980px;margin:0 auto;padding:0 max(5vw,16px)}
header{border-bottom:1px solid var(--line)}
.site{display:inline-block;padding:18px 0 0;font:900 15px var(--nf);letter-spacing:.08em;text-decoration:none;color:var(--c)}
.crumb{font-size:14px;color:var(--mut);margin:20px 0 8px}.crumb a{color:var(--mut)}
h1,h2{font-weight:900;line-height:1.12;margin:0;text-wrap:balance}
h1{font-size:clamp(34px,6vw,54px);padding-bottom:8px;text-shadow:0 0 28px color-mix(in srgb,var(--c) 40%,transparent)}.lead{color:var(--mut);font-size:17px;max-width:680px;margin:10px 0 16px}
.tags{display:flex;flex-wrap:wrap;gap:6px;padding-bottom:30px}.tag{font-size:12.5px;padding:3px 10px;background:rgba(40,60,100,.45);color:#cfdcf5;white-space:nowrap;clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px)}.tag.rc{background:var(--c);color:#05080f;font-weight:700}.stars{color:#ffc94a}.stars i{font-style:normal;color:#3a4a66}
main section{padding:30px 0;border-bottom:1px solid var(--line)}h2{font-size:26px;margin-bottom:16px}
.steps{list-style:none;margin:0;padding:0;max-width:660px}.steps li{display:grid;grid-template-columns:3.6em minmax(0,1fr);gap:12px;align-items:center;padding:10px;margin-bottom:6px;background:var(--panel);border-left:2px solid var(--c)}
.steps .s{font:900 24px/1 var(--nf);color:var(--c);text-align:center;text-shadow:0 0 12px color-mix(in srgb,var(--c) 70%,transparent)}
.pc{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px}.pc h2{font-size:22px}.pro h2{color:var(--good)}.con h2{color:var(--bad)}.pc ul{margin:0;padding:0;list-style:none}.pc li{margin:8px 0;padding-left:18px;position:relative}.pc li::before{content:"";position:absolute;left:2px;top:.62em;width:7px;height:7px;transform:rotate(45deg)}.pro li::before{background:var(--good)}.con li::before{background:var(--bad)}
@media(max-width:620px){.pc{grid-template-columns:1fr}}
.box{background:var(--panel);border-left:2px solid var(--c);padding:14px 16px;margin:0 0 12px}.box b{color:var(--c)}
.rel{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;list-style:none;padding:0;margin:0}.rel a{display:block;background:var(--panel);padding:12px 14px;text-decoration:none;min-height:44px;clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%);border-top:1px solid var(--line2)}.rel small{display:block;color:var(--mut)}
.back{display:inline-block;margin:30px 0;font-weight:700;color:var(--c)}
footer{border-top:1px solid var(--line);padding:22px 0 40px;color:var(--mut);font-size:14px}footer nav{display:flex;flex-wrap:wrap;gap:6px 18px;margin-bottom:8px}
</style>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4294569948976263" crossorigin="anonymous"></script>
</head>
<body>
<header><div class="wrap"><a class="site" href="../">스타크래프트 빌드 도감</a>
<nav class="crumb" aria-label="현재 위치"><a href="../">빌드 도감</a> › ${R[b.r]} › ${esc(t.n)}</nav>
<h1>${esc(t.n)}</h1><p class="lead">${esc(t.sum)}</p><div class="tags">${tags(b)}</div></div></header>
<main class="wrap">
<section><h2>빌드 순서</h2><ol class="steps">${steps(b, t)}</ol><p style="color:var(--mut);font-size:14px;margin:12px 0 0">숫자는 인구수입니다. 화살표(→)는 앞 단계가 끝나는 대로 바로 하라는 뜻이에요. 사이에는 일꾼을 계속 생산하세요.</p></section>
<section class="pc"><div class="pro"><h2>장점</h2>${ul(t.pros)}</div><div class="con"><h2>단점</h2>${ul(t.cons)}</div></section>
<section><h2>언제 쓰고, 무엇을 조심하나요?</h2><div class="box"><b>언제 쓰나요?</b> ${esc(t.when)}</div><div class="box"><b>초보 팁</b> ${esc(t.tip)}</div></section>
<section><h2>다른 ${R[b.r]} 빌드</h2><ul class="rel">${related.map(o => `<li><a href="${o.x.id}.html">${esc(KO.builds[o.k].n)}<small>${vsTxt(o.x)} · ${D[o.x.d]}</small></a></li>`).join('')}</ul></section>
<a class="back" href="../">← 전체 빌드 목록과 용어 사전 보기</a>
</main>
<footer><div class="wrap"><nav><a href="../about.html">소개</a><a href="../privacy.html">개인정보처리방침</a><a href="https://bomnalnote.com/terms.html">이용약관</a><a href="https://bomnalnote.com/notes/starcraft-race-guide.html">종족 고르는 법</a><a href="https://bomnalnote.com/#contact">문의</a></nav>스타크래프트는 Blizzard Entertainment의 게임입니다. 이 페이지는 개인이 정리한 비공식 공략 노트입니다. 스타크래프트: 리마스터(브루드워) 기준이며 인구수 타이밍은 맵과 상황에 따라 1~2 정도 달라질 수 있습니다.</div></footer>
</body>
</html>
`;
};
B.forEach((b, i) => fs.writeFileSync(path.join(dir, b.id + '.html'), page(b, i)));

/* 3) sitemap.xml */
const today = new Date(), d = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
const langs = ['en', 'zh-CN', 'zh-TW', 'ru', 'de', 'fr', 'pl', 'es', 'pt', 'vi'];
const alt = ['<xhtml:link rel="alternate" hreflang="ko" href="' + SITE + '"/>', ...langs.map(l => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE}?lang=${l}"/>`), '<xhtml:link rel="alternate" hreflang="x-default" href="' + SITE + '"/>'].join('');
const urls = [`<url><loc>${SITE}</loc><lastmod>${d}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority>${alt}</url>`,
  ...langs.map(l => `<url><loc>${SITE}?lang=${l}</loc><lastmod>${d}</lastmod><priority>0.8</priority>${alt}</url>`),
  ...B.map(b => `<url><loc>${SITE}builds/${b.id}.html</loc><lastmod>${d}</lastmod><priority>0.7</priority></url>`),
  `<url><loc>${SITE}about.html</loc><lastmod>${d}</lastmod><priority>0.3</priority></url>`,
  `<url><loc>${SITE}privacy.html</loc><lastmod>${d}</lastmod><priority>0.3</priority></url>`];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
console.log('built', B.length, 'build pages; sitemap', urls.length, 'urls');

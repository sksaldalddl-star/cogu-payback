// 공개 페이백 사이트. 내용은 관리 화면(cogu-hobbies → 레퍼럴)에서 고치고, 아래 주소로 읽어 와요.
const API = location.hostname === 'localhost' ? '/__mock.json' : 'https://cogu-hobbies.vercel.app/api/referral-public';
const CACHE = 'pb-data-v1';

const $main = document.getElementById('main');
const $modal = document.getElementById('modal');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => { const t = String(v ?? '').trim(); const n = Number(t.replace(/[^0-9.\-]/g, '')); return t && Number.isFinite(n) ? n : null; };
const pct = (n, d = 4) => (n == null ? '–' : (+n.toFixed(d)).toString() + '%');
const eff = (fee, p) => (fee == null ? null : fee * (1 - (p || 0) / 100));
const won = (n) => Math.round(n).toLocaleString('ko-KR');
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
const lines = (t) => String(t || '').split('\n').map((s) => s.replace(/^\s*(\d+[.)]|[-•✓])\s*/, '').trim()).filter(Boolean);
const para = (t) => String(t || '').split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');

const DEFAULTS = {
  brand: 'COGU 페이백', tagline: '거래소 수수료, 덜 내고 돌려받기',
  heroTitle: '같은 거래, 수수료는 덜 내세요',
  heroText: '검증된 거래소 레퍼럴로 가입하면 거래 수수료의 일부가 자동으로 돌아와요. 거래소별 혜택과 실제 수수료를 한눈에 비교해 보세요.',
};
const DEFAULT_FAQS = [
  ['페이백', '페이백이 뭔가요? 제가 따로 내는 돈이 있나요?', '거래소는 추천 코드로 가입한 회원이 낸 거래 수수료의 일부를 추천인에게 나눠 줘요. 저희는 그 몫의 대부분을 회원님께 다시 돌려드려요.\n그래서 같은 거래를 해도 실제로 내는 수수료가 줄어들어요. 회원님이 추가로 내는 비용은 없어요.'],
  ['페이백', '페이백은 언제, 어디로 들어오나요?', '거래소마다 지급 시점과 받는 지갑이 달라요. "페이백·확인" 메뉴의 지급 일정표에서 확인할 수 있어요.\n대부분 거래 후 자동으로 들어오고, 거래소 점검이나 정책에 따라 늦어질 수 있어요.'],
  ['레퍼럴', '이미 거래소 계정이 있는데 바꿀 수 있나요?', '거래소마다 조건이 달라요. "레퍼럴 변경" 메뉴에서 이용 중인 거래소를 골라 방법을 확인해 주세요.\n자산을 옮기거나 계정을 정리하기 전에는 꼭 먼저 문의해 주세요.'],
  ['레퍼럴', '코드가 잘 등록됐는지 확인하고 싶어요.', '"페이백·확인" 메뉴의 레퍼럴 확인 방법을 따라 해 보세요.\n앱에서 확인이 안 되는 거래소는 거래소 이름과 UID를 문의로 보내 주시면 확인해 드려요.'],
  ['입출금', '업비트·빗썸에서 코인을 보낼 수 있나요?', '비교표의 "입출금"에 업비트·빗썸이 적힌 거래소는 트래블룰 입출금이 돼요. 보낼 때 받는 거래소를 정확히 고르고, 처음엔 소액으로 먼저 보내 보는 걸 권해요.'],
  ['안전', '비밀번호나 인증번호를 알려 줘야 하나요?', '아니요. 저희는 비밀번호, OTP·인증번호, API 비밀키를 절대 묻지 않아요. 확인에 필요한 건 거래소 이름과 UID뿐이에요.\n누군가 저희를 사칭해 이런 정보를 요구하면 응답하지 마세요.'],
].map(([cat, q, a], i) => ({ id: 'd' + i, cat, q, a }));

let DATA = null;
const S = () => ({ ...DEFAULTS, ...Object.fromEntries(Object.entries(DATA?.settings || {}).filter(([, v]) => v)) });
const EX = () => [...(DATA?.exchanges || [])].sort((a, b) => (a.sort || 0) - (b.sort || 0));
const FAQS = () => (DATA?.faqs?.length ? DATA.faqs : DEFAULT_FAQS);
const status = (e) => { const t = today(); if (e.start && e.start > t) return 'soon'; if (e.end && e.end < t) return 'ended'; return 'live'; };
const STATUS = { live: '진행 중', soon: '예정', ended: '종료' };
const contacts = () => { const s = S(); return [[s.contactLabel || '1:1 문의', s.contactUrl], [s.contact2Label || '문의하기', s.contact2Url]].filter(([, u]) => u); };

function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 1800); }
async function copy(text) {
  try { await navigator.clipboard.writeText(text); } catch { const a = document.createElement('textarea'); a.value = text; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
  toast(`코드 ${text} 복사했어요`);
}

/* ---------- 조각 ---------- */
const logo = (x, big) => `<span class="ex-logo${big ? ' big' : ''}" style="--c:${esc(x.color || '#3a4656')}" aria-hidden="true">${esc((x.name || '?').trim().slice(0, 1).toUpperCase())}</span>`;
const codeChip = (x) => (x.code ? `<button type="button" class="code" data-copy="${esc(x.code)}" aria-label="${esc(x.name)} 추천 코드 ${esc(x.code)} 복사"><code>${esc(x.code)}</code><span>복사</span></button>` : '');
const joinBtn = (x, cls = '') => (x.link ? `<a class="btn primary ${cls}" href="${esc(x.link)}" target="_blank" rel="noopener sponsored">혜택 받고 가입</a>` : '');
const fee = (label, f, p) => {
  const o = num(f), e = eff(o, num(p));
  return `<div class="fee"><small>${label}</small>${o == null ? '<b>–</b>' : `<b>${pct(e)}</b>${num(p) ? `<s>${pct(o)}</s>` : ''}`}</div>`;
};
const contactBtns = (cls = '') => {
  const list = contacts(), mail = S().email;
  if (!list.length && !mail) return '<p class="muted small">문의 채널을 준비하고 있어요.</p>';
  return list.map(([l, u], i) => `<a class="btn ${i ? '' : 'primary'} ${cls}" href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join('') + (mail ? `<a class="btn ${cls}" href="mailto:${esc(mail)}">이메일 문의</a>` : '');
};
const empty = (msg) => `<div class="empty"><p>${msg}</p><div class="row">${contactBtns()}</div></div>`;

/* ---------- 홈 ---------- */
function home() {
  const s = S(), ex = EX();
  const best = ex.filter((x) => num(x.payback) != null).sort((a, b) => num(b.payback) - num(a.payback))[0];
  const live = (DATA?.events || []).filter((e) => status(e) === 'live');
  return `
  <section class="hero">
    <div class="hero-txt">
      <p class="eyebrow">${esc(s.tagline)}</p>
      <h1>${esc(s.heroTitle)}</h1>
      <p class="lead">${esc(s.heroText)}</p>
      <div class="row"><a class="btn primary lg" href="#compare" data-scroll>거래소 혜택 비교</a><a class="btn lg" href="#calc" data-scroll>내 페이백 계산</a></div>
      <a class="hero-link" href="#/change">이미 거래소 계정이 있나요? 레퍼럴 변경 방법 →</a>
    </div>
    <div class="hero-card" aria-label="요약">
      <div class="stat"><small>최고 페이백</small><b>${best ? pct(num(best.payback), 1) : '–'}</b><span>${best ? esc(best.name) : '준비 중'}</span></div>
      <div class="stat"><small>제휴 거래소</small><b>${ex.length}곳</b><span>코드 하나로 바로 적용</span></div>
      <div class="stat"><small>진행 중 이벤트</small><b>${live.length}개</b><span>${s.updated ? '업데이트 ' + esc(s.updated.slice(5).replace('-', '/')) : '매달 갱신'}</span></div>
    </div>
  </section>
  <section class="trust" aria-label="안심 포인트">
    <div><b>추가 비용 0원</b><span>거래소가 주는 수수료 몫을 돌려받는 구조예요</span></div>
    <div><b>자동 지급</b><span>페이백은 거래소가 계정으로 직접 넣어 줘요</span></div>
    <div><b>UID만 확인</b><span>비밀번호·인증번호는 절대 묻지 않아요</span></div>
    <div><b>1:1 도움</b><span>가입부터 레퍼럴 확인까지 같이 봐 드려요</span></div>
  </section>
  <section id="compare" class="sec">
    <div class="sec-head"><div><p class="eyebrow">EXCHANGE BENEFITS</p><h2>거래소별 혜택 한눈에 보기</h2></div><span class="muted small">수수료는 페이백을 뺀 실제 부담이에요${s.updated ? ` · ${esc(s.updated)} 기준` : ''}</span></div>
    ${ex.length ? compareTable(ex) : empty('제휴 거래소 정보를 준비하고 있어요. 궁금한 점은 문의해 주세요.')}
  </section>
  <section class="sec steps-sec"><div class="sec-head"><div><p class="eyebrow">HOW IT WORKS</p><h2>처음이라면 이렇게 시작해요</h2></div></div>
    <ol class="steps">
      <li><b>거래소 고르기</b><span>페이백과 입출금 방식을 비교해 나에게 맞는 거래소를 골라요.</span></li>
      <li><b>혜택 받고 가입</b><span>"혜택 받고 가입" 버튼으로 가입하면 추천 코드가 자동으로 들어가요. 직접 입력할 땐 코드를 복사해 붙여 넣어요.</span></li>
      <li><b>본인 인증(KYC)</b><span>거래소 안내에 따라 신분증 인증을 마쳐요. 거래소별 가이드에 순서가 있어요.</span></li>
      <li><b>거래하면 자동 페이백</b><span>거래할 때마다 수수료 일부가 정해진 시간에 계정으로 들어와요.</span></li>
    </ol></section>
  ${calcSection(ex)}
  ${live.length ? `<section class="sec"><div class="sec-head"><div><p class="eyebrow">EVENTS</p><h2>지금 진행 중인 이벤트</h2></div><a class="more" href="#/events">전체 보기 →</a></div><div class="ev-grid">${live.slice(0, 3).map(evCard).join('')}</div></section>` : ''}
  <section class="sec"><div class="sec-head"><div><p class="eyebrow">FAQ</p><h2>자주 묻는 질문</h2></div><a class="more" href="#/support">고객센터 →</a></div>${faqList(FAQS().slice(0, 4))}</section>
  <section class="cta"><div><h2>가입하다 막히면 바로 물어보세요</h2><p>거래소 이름과 UID만 알려 주시면 레퍼럴 적용 여부도 확인해 드려요.</p></div><div class="row">${contactBtns('lg')}</div></section>`;
}
function compareTable(ex) {
  return `<div class="cmp" role="table" aria-label="거래소 혜택 비교">
    <div class="cmp-head" role="row"><span role="columnheader">거래소</span><span role="columnheader">페이백</span><span role="columnheader">지정가</span><span role="columnheader">시장가</span><span role="columnheader">입출금</span><span role="columnheader">추천 코드</span><span role="columnheader"></span></div>
    ${ex.map((x, i) => `<article class="cmp-row${i === 0 && x.tag ? ' top' : ''}" role="row">
      <a class="cmp-name" href="#/x/${encodeURIComponent(x.id)}" role="cell">${logo(x)}<span><b>${esc(x.name)}</b>${x.tag ? `<em class="badge">${esc(x.tag)}</em>` : ''}${x.intro ? `<small>${esc(x.intro)}</small>` : x.market ? `<small>${esc(x.market)}</small>` : ''}</span></a>
      <div class="cmp-pay" role="cell"><b>${num(x.payback) == null ? '–' : pct(num(x.payback), 1)}</b><small>페이백</small></div>
      <div role="cell">${fee('지정가', x.maker, x.payback)}</div>
      <div role="cell">${fee('시장가', x.taker, x.payback)}</div>
      <div class="cmp-dep" role="cell"><small>입출금</small><span>${esc(x.deposit || '–')}</span></div>
      <div role="cell">${codeChip(x)}</div>
      <div class="cmp-go" role="cell">${joinBtn(x)}<a class="btn ghost" href="#/x/${encodeURIComponent(x.id)}">이용 가이드</a></div>
    </article>`).join('')}</div>`;
}
const PRESETS = [['1천만', 1e7], ['1억', 1e8], ['5억', 5e8], ['10억', 1e9]];
let calcState = { vol: 1e8, mode: 'taker' };
function calcRows(ex) {
  return ex.map((x) => {
    const p = num(x.payback) || 0, m = num(x.maker), t = num(x.taker);
    const f = calcState.mode === 'maker' ? m : calcState.mode === 'mix' ? (m == null || t == null ? null : (m + t) / 2) : t;
    if (f == null || !p) return null;
    const gross = (calcState.vol * f) / 100, back = (gross * p) / 100;
    return { x, back, net: gross - back };
  }).filter(Boolean).sort((a, b) => b.back - a.back);
}
function calcResult(ex) {
  const rows = calcRows(ex), max = Math.max(1, ...rows.map((r) => r.back));
  if (!rows.length) return '<p class="muted">페이백 정보가 준비되면 계산 결과가 나와요.</p>';
  return `<ol class="calc-list">${rows.map((r, i) => `<li>${logo(r.x)}<span class="calc-name">${esc(r.x.name)}${i === 0 ? ' <em class="badge">최대</em>' : ''}</span>
    <div class="calc-bar"><i style="width:${(r.back / max) * 100}%"></i></div>
    <span class="calc-num"><b>+${won(r.back)}원</b><small>1년이면 +${won(r.back * 12)}원</small></span></li>`).join('')}</ol>`;
}
function calcSection(ex) {
  return `<section id="calc" class="sec calc"><div class="sec-head"><div><p class="eyebrow">CALCULATOR</p><h2>한 달에 얼마나 돌려받을까?</h2></div></div>
    <div class="calc-box"><div class="calc-in">
      <label class="field">한 달 거래량 (포지션 규모, 원)<input id="calcVol" inputmode="numeric" value="${won(calcState.vol)}"></label>
      <div class="chips">${PRESETS.map(([l, v]) => `<button type="button" class="chip${calcState.vol === v ? ' on' : ''}" data-vol="${v}">${l}</button>`).join('')}</div>
      <div class="seg" role="radiogroup" aria-label="주문 방식">${[['taker', '시장가 위주'], ['maker', '지정가 위주'], ['mix', '반반']].map(([k, l]) => `<button type="button" role="radio" aria-checked="${calcState.mode === k}" data-mode="${k}">${l}</button>`).join('')}</div>
      <p class="muted small">레버리지 거래는 증거금이 아니라 포지션 규모에 수수료가 붙어요. 예: 증거금 100만 원 × 10배 = 거래량 1,000만 원.</p>
    </div><div class="calc-out" id="calcOut">${calcResult(ex)}</div></div></section>`;
}

/* ---------- 거래소 가이드 ---------- */
function exPage(id) {
  const ex = EX(), x = ex.find((e) => e.id === id);
  if (!x) return empty('찾는 거래소가 없어요. <a href="#/">거래소 목록</a>으로 돌아가 주세요.');
  const steps = lines(x.signupSteps), check = lines(x.checkGuide);
  return `
  <nav class="crumb"><a href="#/">거래소 혜택</a> / <span>${esc(x.name)}</span></nav>
  <section class="ex-hero" style="--c:${esc(x.color || '#3a4656')}">
    ${logo(x, true)}
    <div class="ex-hero-txt"><p class="eyebrow">USER GUIDE</p><h1>${esc(x.name)} 이용 가이드</h1><p class="lead">${esc(x.intro || `${x.name} 수수료 페이백과 가입·확인 방법을 정리했어요.`)}</p></div>
    <div class="ex-hero-act">${codeChip(x)}${joinBtn(x, 'lg')}${x.appUrl ? `<a class="btn lg" href="${esc(x.appUrl)}" target="_blank" rel="noopener">공식 앱 설치</a>` : ''}</div>
  </section>
  <div class="ex-switch" aria-label="다른 거래소">${ex.map((e) => `<a href="#/x/${encodeURIComponent(e.id)}" class="${e.id === id ? 'on' : ''}">${esc(e.name)}</a>`).join('')}</div>
  <section class="ex-grid">
    <div class="box pay-box"><p class="eyebrow">FEE PAYBACK</p><h2>수수료 페이백 <span class="hl">${num(x.payback) == null ? '–' : pct(num(x.payback), 1)}</span></h2>
      <dl class="kv"><div><dt>지급 시점</dt><dd>${esc(x.payoutTime || '문의로 안내해 드려요')}</dd></div><div><dt>받는 곳</dt><dd>${esc(x.payoutWallet || '거래소 계정으로 자동 입금')}</dd></div></dl>
      <div class="fee-pair">${fee('지정가 (메이커)', x.maker, x.payback)}${fee('시장가 (테이커)', x.taker, x.payback)}</div>
      <p class="muted small">위 숫자는 페이백을 뺀 실제 부담이고, 줄 그은 숫자가 거래소 기본 수수료예요.</p></div>
    <div class="box"><p class="eyebrow">DEPOSIT</p><h2>입출금</h2><p>${esc(x.deposit || '문의로 안내해 드려요')}</p>
      <p class="muted small">국내 거래소에서 보낼 때는 받는 거래소를 정확히 고르고, 처음엔 소액으로 먼저 보내 보세요.</p></div>
  </section>
  ${steps.length ? `<section class="sec"><div class="sec-head"><div><p class="eyebrow">SIGN UP</p><h2>가입 순서</h2></div></div><ol class="steps">${steps.map((s) => `<li><span>${esc(s)}</span></li>`).join('')}</ol></section>` : ''}
  <section class="sec"><div class="sec-head"><div><p class="eyebrow">REFERRAL CHECK</p><h2>레퍼럴이 잘 걸렸는지 확인하기</h2></div></div>
    ${check.length ? `<ol class="steps small">${check.map((s) => `<li><span>${esc(s)}</span></li>`).join('')}</ol>` : `<p>앱에서 확인하기 어려운 거래소예요. 거래소 이름과 UID를 문의로 보내 주시면 확인해 드려요.</p>`}
    <p class="safe">🔒 확인에 필요한 건 UID뿐이에요. 비밀번호·인증번호·API 비밀키는 절대 보내지 마세요.</p></section>
  ${x.changeGuide ? `<section class="sec" id="change"><div class="sec-head"><div><p class="eyebrow">EXISTING ACCOUNT</p><h2>이미 계정이 있다면</h2></div></div><div class="box prose">${para(x.changeGuide)}</div></section>` : ''}
  <section class="cta"><div><h2>${esc(x.name)} 시작하기</h2><p>가입하다 막히거나 페이백이 안 들어오면 언제든 물어보세요.</p></div><div class="row">${joinBtn(x, 'lg')}${contactBtns('lg')}</div></section>`;
}

/* ---------- 레퍼럴 변경 ---------- */
function changePage() {
  const ex = EX();
  return `<section class="page-hero"><p class="eyebrow">EXISTING ACCOUNT</p><h1>이미 계정이 있어도 바꿀 수 있어요</h1>
    <p class="lead">거래소마다 레퍼럴을 바꾸는 방법과 조건이 달라요. 이용 중인 거래소를 골라 확인해 보세요.</p></section>
  <p class="warn">⚠️ 계정 탈퇴, KYC 해제, 자산 이동 전에는 거래소 최신 정책을 다시 확인하고, 헷갈리면 먼저 문의해 주세요.</p>
  ${ex.length ? `<div class="acc">${ex.map((x) => `<details class="acc-item"><summary>${logo(x)}<b>${esc(x.name)}</b><span class="muted small">${x.changeGuide ? '변경 방법 보기' : '문의로 안내'}</span></summary>
    <div class="acc-body">${x.changeGuide ? `<div class="prose">${para(x.changeGuide)}</div>` : '<p>이 거래소는 계정 상황에 따라 방법이 달라요. 거래소 이름과 UID를 보내 주시면 가능한 방법을 알려 드려요.</p>'}
      <div class="row">${joinBtn(x)}<a class="btn" href="#/x/${encodeURIComponent(x.id)}">${esc(x.name)} 가이드</a></div></div></details>`).join('')}</div>` : empty('거래소 정보를 준비하고 있어요.')}
  <section class="benefits"><h2>바꾸면 이런 점이 좋아요</h2><div class="trust">
    <div><b>수수료 페이백</b><span>앞으로 하는 거래마다 수수료 일부를 돌려받아요</span></div>
    <div><b>이벤트 안내</b><span>거래소 대회·신규 가입 혜택을 놓치지 않게 알려 드려요</span></div>
    <div><b>1:1 도움</b><span>변경 과정에서 막히면 같이 확인해 드려요</span></div></div></section>`;
}

/* ---------- 이벤트 ---------- */
let evFilter = '전체';
function evCard(e) {
  const st = status(e), x = EX().find((v) => v.name === e.exchange);
  return `<button type="button" class="ev" data-ev="${esc(e.id)}">
    <div class="ev-img" style="--c:${esc(x?.color || '#21d07a')}">${e.image ? `<img src="${esc(e.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span>${esc(e.exchange || '')}</span>`}<em class="st ${st}">${STATUS[st]}</em></div>
    <div class="ev-body"><small>${esc(e.exchange || '')}${e.kind ? ' · ' + esc(e.kind) : ''}</small><b>${esc(e.title)}</b>${e.prize ? `<span class="ev-prize">${esc(e.prize)}</span>` : ''}<small class="muted">${esc(e.start || '')} ~ ${esc(e.end || '')}</small></div></button>`;
}
function eventsPage() {
  const all = [...(DATA?.events || [])].sort((a, b) => String(b.start || '').localeCompare(String(a.start || '')));
  const names = [...new Set(all.map((e) => e.exchange).filter(Boolean))];
  const shown = all.filter((e) => (evFilter === '종료' ? status(e) === 'ended' : status(e) !== 'ended' && (evFilter === '전체' || e.exchange === evFilter)));
  return `<section class="page-hero"><p class="eyebrow">EVENTS</p><h1>대회 · 이벤트</h1><p class="lead">거래소별 트레이딩 대회와 신규 가입 혜택을 모았어요. 참가 조건을 꼭 확인하세요.</p></section>
    <div class="chips" role="group" aria-label="거래소 필터">${['전체', ...names, '종료'].map((n) => `<button type="button" class="chip${evFilter === n ? ' on' : ''}" data-evf="${esc(n)}">${n === '종료' ? '종료된 이벤트' : esc(n)}</button>`).join('')}</div>
    ${shown.length ? `<div class="ev-grid">${shown.map(evCard).join('')}</div>` : '<div class="empty"><p>지금 보여 드릴 이벤트가 없어요.</p></div>'}
    <p class="muted small">상금과 혜택은 거래소가 지급하며, 지급 시점은 거래소 심사에 따라 달라질 수 있어요.</p>`;
}
function openEvent(id) {
  const e = (DATA?.events || []).find((v) => v.id === id); if (!e) return;
  const st = status(e);
  $modal.innerHTML = `<div class="modal-in">${e.image ? `<img class="modal-img" src="${esc(e.image)}" alt="" referrerpolicy="no-referrer">` : ''}
    <p class="eyebrow">${esc(e.exchange || '')}${e.kind ? ' · ' + esc(e.kind) : ''} · <em class="st ${st}">${STATUS[st]}</em></p><h2 id="modalTitle">${esc(e.title)}</h2>
    ${e.prize ? `<p class="ev-prize">${esc(e.prize)}</p>` : ''}<p class="muted">${esc(e.start || '')} ~ ${esc(e.end || '')}</p>
    ${lines(e.conditions).length ? `<ul class="cond">${lines(e.conditions).map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
    <div class="row">${e.link ? `<a class="btn primary" href="${esc(e.link)}" target="_blank" rel="noopener">이벤트 바로가기</a>` : ''}<button type="button" class="btn" data-close>닫기</button></div></div>`;
  $modal.showModal();
}

/* ---------- 페이백·확인 ---------- */
function paybackPage() {
  const ex = EX(), s = S();
  return `<section class="page-hero"><p class="eyebrow">PAYBACK & REFERRAL</p><h1>페이백 지급 일정과 레퍼럴 확인</h1><p class="lead">언제, 어디로 들어오는지와 내 계정에 레퍼럴이 걸렸는지 확인하는 방법이에요.</p></section>
  <section class="sec"><div class="sec-head"><div><h2>거래소별 지급 일정</h2></div>${s.updated ? `<span class="muted small">최종 업데이트 ${esc(s.updated)}</span>` : ''}</div>
    ${ex.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>거래소</th><th>페이백</th><th>지급 시점</th><th>받는 곳</th></tr></thead><tbody>${ex.map((x) => `<tr><td><a href="#/x/${encodeURIComponent(x.id)}" class="tbl-ex">${logo(x)}${esc(x.name)}</a></td><td class="hl">${num(x.payback) == null ? '–' : pct(num(x.payback), 1)}</td><td>${esc(x.payoutTime || '문의')}</td><td>${esc(x.payoutWallet || '–')}</td></tr>`).join('')}</tbody></table></div>` : empty('거래소 정보를 준비하고 있어요.')}
    <p class="muted small">거래소 점검·정책 변경이나 계정 상태에 따라 지급이 늦어질 수 있어요.</p></section>
  <section class="sec"><div class="sec-head"><div><h2>레퍼럴 확인 방법</h2></div></div>
    <div class="acc">${ex.map((x) => `<details class="acc-item"><summary>${logo(x)}<b>${esc(x.name)}</b><span class="muted small">${x.checkGuide ? '앱에서 직접 확인' : '문의로 확인'}</span></summary><div class="acc-body">
      ${lines(x.checkGuide).length ? `<ol class="steps small">${lines(x.checkGuide).map((c) => `<li><span>${esc(c)}</span></li>`).join('')}</ol>` : '<p>거래소 이름과 UID를 문의로 보내 주시면 확인해 드려요.</p>'}
      ${x.code ? `<p class="small">확인 화면에 <b>${esc(x.code)}</b> 이(가) 보이면 정상 적용이에요.</p>` : ''}</div></details>`).join('')}</div>
    <div class="help-box"><b>확인이 안 되나요?</b><p>거래소 이름과 UID를 보내 주세요. 비밀번호·인증번호·API 비밀키는 절대 보내지 마세요.</p><div class="row">${contactBtns()}</div></div></section>`;
}

/* ---------- 고객센터 ---------- */
let faqQ = '', faqCat = '전체';
function faqList(list) {
  return list.length ? `<div class="acc">${list.map((f) => `<details class="acc-item faq"><summary><em class="badge soft">${esc(f.cat || '기타')}</em><b>${esc(f.q)}</b></summary><div class="acc-body prose">${para(f.a)}</div></details>`).join('')}</div>` : '<p class="muted">찾는 질문이 없어요. 아래 문의하기로 물어봐 주세요.</p>';
}
function supportPage() {
  const all = FAQS(), cats = ['전체', ...new Set(all.map((f) => f.cat || '기타'))];
  const q = faqQ.trim().toLowerCase();
  const shown = all.filter((f) => (faqCat === '전체' || (f.cat || '기타') === faqCat) && (!q || (f.q + ' ' + f.a).toLowerCase().includes(q)));
  return `<section class="page-hero"><p class="eyebrow">SUPPORT</p><h1>고객센터</h1><p class="lead">궁금한 내용을 검색하거나, 바로 1:1로 물어보세요.</p></section>
  <div class="support-grid"><div>
    <label class="search"><span aria-hidden="true">🔍</span><input id="faqSearch" type="search" placeholder="질문 검색 (예: 페이백, 업비트)" value="${esc(faqQ)}" aria-label="질문 검색"></label>
    <div class="chips">${cats.map((c) => `<button type="button" class="chip${faqCat === c ? ' on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div id="faqOut">${faqList(shown)}</div></div>
    <aside class="box contact-box"><h2>1:1 문의</h2><p>가입, KYC, 레퍼럴 확인, 페이백 누락까지 도와드려요.</p><div class="col">${contactBtns('block')}</div>
      <p class="safe small">🔒 비밀번호·OTP·API 비밀키는 절대 묻지 않아요. 요구하는 사람이 있다면 사칭이에요.</p></aside></div>`;
}

/* ---------- 라우터 ---------- */
function route() {
  const h = location.hash.replace(/^#/, '') || '/';
  if (h && !h.startsWith('/')) return; // 같은 페이지 안 이동(#compare 등)
  const [, page, arg] = h.split('/');
  const key = page || 'home';
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === (key === 'x' ? 'home' : key)));
  const html = key === 'x' ? exPage(decodeURIComponent(arg || '')) : key === 'change' ? changePage() : key === 'events' ? eventsPage() : key === 'payback' ? paybackPage() : key === 'support' ? supportPage() : home();
  $main.innerHTML = html;
  const s = S(), titles = { change: '레퍼럴 변경', events: '이벤트', payback: '페이백·확인', support: '고객센터' };
  const exName = key === 'x' ? EX().find((e) => e.id === decodeURIComponent(arg || ''))?.name : '';
  document.title = (exName ? exName + ' 이용 가이드 · ' : titles[key] ? titles[key] + ' · ' : '') + s.brand;
  bind();
  window.scrollTo({ top: 0 });
  closeMenu();
}
function bind() {
  $main.querySelectorAll('[data-copy]').forEach((b) => (b.onclick = () => copy(b.dataset.copy)));
  $main.querySelectorAll('[data-scroll]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); document.querySelector(a.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth' }); }));
  $main.querySelectorAll('[data-ev]').forEach((b) => (b.onclick = () => openEvent(b.dataset.ev)));
  $main.querySelectorAll('[data-evf]').forEach((b) => (b.onclick = () => { evFilter = b.dataset.evf; route(); }));
  $main.querySelectorAll('[data-cat]').forEach((b) => (b.onclick = () => { faqCat = b.dataset.cat; route(); }));
  const fs = document.getElementById('faqSearch');
  if (fs) fs.oninput = () => { faqQ = fs.value; const all = FAQS(), q = faqQ.trim().toLowerCase(); document.getElementById('faqOut').innerHTML = faqList(all.filter((f) => (faqCat === '전체' || (f.cat || '기타') === faqCat) && (!q || (f.q + ' ' + f.a).toLowerCase().includes(q)))); };
  const vol = document.getElementById('calcVol');
  const refresh = () => { document.getElementById('calcOut').innerHTML = calcResult(EX()); };
  if (vol) {
    vol.oninput = () => { const n = Number(vol.value.replace(/[^0-9]/g, '')); calcState.vol = n || 0; refresh(); $main.querySelectorAll('[data-vol]').forEach((c) => c.classList.toggle('on', Number(c.dataset.vol) === calcState.vol)); };
    vol.onblur = () => (vol.value = won(calcState.vol));
    $main.querySelectorAll('[data-vol]').forEach((c) => (c.onclick = () => { calcState.vol = Number(c.dataset.vol); vol.value = won(calcState.vol); refresh(); $main.querySelectorAll('[data-vol]').forEach((d) => d.classList.toggle('on', d === c)); }));
    $main.querySelectorAll('[data-mode]').forEach((c) => (c.onclick = () => { calcState.mode = c.dataset.mode; refresh(); $main.querySelectorAll('[data-mode]').forEach((d) => d.setAttribute('aria-checked', d === c)); }));
  }
}

/* ---------- 공통 틀 ---------- */
function chrome() {
  const s = S();
  ['brand', 'footBrand', 'footBrand2'].forEach((id) => (document.getElementById(id).textContent = s.brand));
  document.querySelector('.logo-mark').textContent = s.brand.trim().slice(0, 1).toUpperCase();
  document.getElementById('footTag').textContent = s.tagline;
  document.getElementById('footMail').innerHTML = s.email ? `문의: <a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : '';
  const n = document.getElementById('notice'); n.hidden = !s.notice; n.textContent = s.notice || '';
  const list = contacts();
  document.getElementById('helpPanel').innerHTML = `<b>무엇을 도와드릴까요?</b><a href="#/support">자주 묻는 질문 보기</a><a href="#/payback">레퍼럴 확인 방법</a><a href="#/change">레퍼럴 변경 방법</a>
    ${list.map(([l, u]) => `<a class="btn primary block" href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join('')}<p class="muted small">비밀번호·인증번호는 절대 묻지 않아요.</p>`;
}
const help = document.getElementById('helpBtn'), panel = document.getElementById('helpPanel');
help.onclick = () => { panel.hidden = !panel.hidden; help.setAttribute('aria-expanded', !panel.hidden); };
panel.addEventListener('click', (e) => { if (e.target.closest('a')) { panel.hidden = true; help.setAttribute('aria-expanded', 'false'); } });
const menu = document.getElementById('menuBtn'), nav = document.getElementById('nav');
function closeMenu() { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }
menu.onclick = () => { const o = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', o); };
document.getElementById('themeBtn').onclick = () => {
  const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  const next = cur === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = next; try { localStorage.setItem('pb-theme', next); } catch {}
};
$modal.addEventListener('click', (e) => { if (e.target === $modal || e.target.closest('[data-close]')) $modal.close(); });
document.getElementById('year').textContent = new Date().getFullYear();
window.addEventListener('hashchange', route);

async function boot() {
  try { DATA = JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch {}
  if (DATA) { chrome(); route(); }
  try {
    const r = await fetch(API, { cache: 'no-cache' });
    if (!r.ok) throw Error();
    const fresh = await r.json();
    const changed = JSON.stringify(fresh) !== JSON.stringify(DATA);
    DATA = fresh; try { localStorage.setItem(CACHE, JSON.stringify(fresh)); } catch {}
    if (changed) { chrome(); route(); }
  } catch {
    if (!DATA) { DATA = { exchanges: [], events: [], faqs: [], settings: {} }; chrome(); route(); toast('정보를 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.'); }
  }
}
boot();

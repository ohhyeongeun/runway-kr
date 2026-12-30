"use strict";
const $ = (sel) => document.querySelector(sel);
const { founders, groups, businesses, markets } = Data;
const { money, forecast, debt } = Game;
const paths = {
  book: "M12 6c-3-3-7-2-10-2v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 2v14",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9c0-4 7-4 6 0 0 2-3 2-3 5m0 3h.01",
  on: "M11 4 6 9H2v6h4l5 5z M15 9q3 3 0 6m3-10q7 7 0 14",
  off: "M11 4 6 9H2v6h4l5 5z M16 10l5 5m0-5-5 5",
  arrow: "M3 12h17m-7-7 7 7-7 7",
  back: "M21 12H4m7 7-7-7 7-7",
  dice: "M5 3h14l2 2v14l-2 2H5l-2-2V5z M8 8h.01M12 12h.01M16 16h.01M8 16h.01M16 8h.01",
  check: "m5 12 4 4L19 6",
  cross: "M5 5l14 14M5 19 19 5",
  chart: "M4 20v-8h3v8zM11 20V5h3v15zM18 20V9h3v11z",
  pin: "M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  bag: "M2 7h20v13H2zm6 0V4h8v3M2 11l10 3 10-3m-10 2v3",
  flag: "M5 22V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0",
  bulb: "M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM10 21h4",
  user: "M17 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 21q0-7 9-7t9 7",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  home: "M3 10l9-7 9 7v11H3zm6 11v-8h6v8",
  out: "M14 4h6v6m0-6L10 14M9 5H4v15h15v-5",
  save: "M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
};
const icon = (k, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k === "dice" ? 2.5 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const coin = `<svg width="17" height="17" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path fill="#c37923" d="M5 1h6v2h2v2h2v7h-2v2h-2v1H5v-1H3v-2H1V5h2V3h2z"/><path fill="#ffcd4f" d="M5 1h6v2h2v2h1v5h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2z"/><path fill="#ed8f30" d="M7 4h3v7H7z"/><path fill="#fff1a1" d="M4 4h2v3H4zM6 2h4v2H6zM7 4h1v6H7z"/></svg>`;
const esc = (x) => String(x).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const app = $("#app"),
  dialog = $("#dialog");
const key = "runway-kr.save.1";
const fmt = (n) => n.toLocaleString("ko-KR");
const pad = (n) => String(n).padStart(2, "0");
const tone = (n) => (n < 0 ? "red" : "green");
const sign = (n) => (n > 0 ? "+" : "") + fmt(n);
const won = (n) => (n % 10000 === 0 && n > 0 ? n / 10000 + "억 원" : money(n));
const portrait = (id, cls = "") =>
  `<span class="face ${cls}" style="--x:${(id % 3) * 50}%;--y:${Math.floor(id / 3) * 100}%" aria-hidden="true"></span>`;
const get = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
let saved = get(key),
  sound = get("runway-audio") ?? true,
  storageOk = true;
if (saved && (!Array.isArray(saved.ledger) || !businesses[saved.biz])) saved = null;
let s = null,
  step = 0,
  tab = 0,
  group = -1,
  query = "",
  cfg = { founder: 0, biz: 0, name: "새벽상사", market: 0 },
  timer,
  ctx;
function save() {
  saved = s;
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    storageOk = false;
  }
}
function beep(high = false) {
  if (!sound) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") ctx.resume();
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime;
    o.type = "triangle";
    o.frequency.value = high ? 820 : 510;
    o.frequency.exponentialRampToValueAtTime(high ? 1220 : 270, t + 0.085);
    g.gain.setValueAtTime(0.052, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(t + 0.13);
  } catch {}
}
function notify(message) {
  $("#alert").textContent = message;
  $("#alert").classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => $("#alert").classList.remove("show"), 2700);
}
function nav() {
  $("#nav").innerHTML = `<div class="wrap between">
    <button class="brand" data-do="home" aria-label="런웨이 시작 화면"><i></i>RUNWAY</button>
    <span class="brandSub">창업 생존 시뮬레이터</span>
    <div class="tools">
    ${s ? `<button data-do="home" aria-label="시작 화면">${icon("home")}<span>시작 화면</span></button>` : ""}
    <button data-do="library" aria-label="실패 사례집">${icon("book")}<span>실패 사례집</span></button>
    <button data-do="help" aria-label="게임 방법">${icon("help")}<span>게임 방법</span></button>
    <button data-do="audio" class="audio" aria-label="효과음 ${sound ? "끄기" : "켜기"}" title="효과음 ${sound ? "끄기" : "켜기"}">${icon(sound ? "on" : "off", 19)}</button>
    </div></div>`;
}
function modal(title, body, wide = false) {
  dialog.className = wide ? "wide" : "";
  dialog.innerHTML = `<div class="between dialoghead"><h2 id="dialogTitle">${title}</h2><button data-do="dismiss" aria-label="닫기">${icon("cross", 20)}</button></div><section class="dialogbody">${body}</section>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function link(label, url) {
  return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}${icon("out", 14)}</a>`;
}
function library(first) {
  const order = Stories.sources.map((x, i) => i);
  if (first != null && first !== "") order.unshift(...order.splice(order.indexOf(Number(first)), 1));
  modal(
    "실패 사례집",
    `<p class="lead">실제 창업자들이 돌아본 실패와 위기입니다. 게임 속 인물과 사건, 선택의 결과는 각색한 이야기입니다.</p>
    <div class="cases">${order
      .map((i) => {
        const [name, title, summary, effect, label, url] = Stories.sources[i];
        return `<article><span class="eyebrow">${pad(i + 1)} / ${name}</span><h3>${title}</h3><p>${summary}</p><div class="note">게임 속 주제 · ${effect}</div>${link(label + " 읽기", url)}</article>`;
      })
      .join(
        "",
      )}</div><h3>제도와 절차 참고 자료</h3><div class="refs">${Stories.official.map((x) => link(...x)).join("")}</div>
    <p class="dim">지원 요건과 금액, 선정 확률, 법률 및 금융 결과는 게임 설정입니다. 실제 신청·투자·법률 상담에는 해당 기관과 전문가의 최신 안내를 확인하세요.</p>`,
    true,
  );
}
const guide = `<div class="guide">
  <h3>01　36개월을 버티고 흑자를 쌓으세요</h3><p>배경과 직업, 첫 시장을 고릅니다. 매월 사건을 해결하고 행동을 두 번까지 선택한 뒤 결산합니다. 쓰지 않은 행동당 체력 3을 회복합니다. 진행 상황은 이 브라우저에 자동 저장됩니다.</p>
  <h3>02　매출과 입금은 다릅니다</h3><p>수요·품질·평판과 도시가 예상 매출을 결정합니다. 실제 주문은 예상 수요의 80~120% 사이에서 변하며, 처리 한도를 넘기면 주문을 놓치고 팀과 고객이 지칩니다. 인건비도 함께 계산하고 직원을 뽑으세요.</p>
  <p>본업 이익은 매출에서 원가, 고정비, 급여, 이자와 현금으로 부담한 사건·행동 비용을 뺀 게임 지표입니다. 일회성 수입과 투자·대출은 제외합니다. 미수금, 원금 상환까지 반영한 월말 잔액은 장부에서 확인하세요.</p>
  <h3>03　필요할 때 자금을 조달하세요</h3><p>대학·정부 지원은 한국에 본점을 둔 회사가 초기부터 신청할 수 있습니다. 사업비는 품질 개선, 고객 캠페인, 법무 점검에만 자동 사용합니다. 투자 유치는 지분을 희석합니다. 운영사 투자를 받으면 별도 R&amp;D 심사에도 도전할 수 있습니다.</p>
  <h3>04　파산 전에 선택할 수 있는 일</h3><p>월말 적자가 현금 잔액을 넘으면 비상 협상에 들어갑니다. 차입이나 구조조정으로 부족분을 채우거나 법인파산을 신청할 수 있습니다. 월말에 체력이나 팀 신뢰가 0이 되거나 법적 위험이 100에 이르면 경영이 끝납니다.</p>
  <h3>05　두 가지 성공 경로</h3><p>36개월 차에 6개월 연속 흑자, 누적 본업 이익 1억 4,000만 원, 부채 차감 후 6개월치 고정비·급여, 품질과 평판 각 80 이상, 신뢰 65 이상, 법적 위험 25 이하가 필요합니다.</p><p>1~2개 도시에서는 지분 50%와 최근 6개월 평균 매출 2,200만 원, 3개 도시 이상에서는 평균 매출 3,400만 원을 달성하세요. 조건을 놓쳐도 생존 결말과 복기 기록이 남습니다.</p>
  <p class="dim">한국에 설립한 가상 법인의 운영을 단순화했습니다. 금액은 모두 원화이며, 모든 확률과 시장 수치는 게임용입니다. 실제 사업·투자·법률 판단 자료로 사용할 수 없습니다.</p></div>`;
function steps() {
  return `<div class="steps between"><nav aria-label="게임 설정">${["창업가 선택", "직업·사업 선택", "회사 설립"].map((x, i) => `<button data-do="step" data-v="${i}" class="${i === step ? "here" : i < step ? "past" : ""}" ${i > step ? "disabled" : ""}><b>${i < step ? icon("check", 15) : pad(i + 1)}</b>${x}</button>`).join("<i></i>")}</nav>
    <button data-do="dice" aria-label="무작위 선택" class="sub">${icon("dice", 18)}<span>무작위 선택</span></button></div>`;
}
function setupView(scroll = false) {
  nav();
  const a = founders[cfg.founder],
    b = businesses[cfg.biz];
  const title = ["창업가를 선택하세요", "어떤 사업을 할까요?", "회사를 설립하세요"][step];
  const description = [
    "서로 다른 출발선, 같은 목표. 36개월 동안 회사를 지켜내세요.",
    "직업에 따라 사업의 원가와 현장에서 만날 문제가 달라집니다.",
    "첫 시장을 선택하고 회사 이름을 정하면 첫 달이 시작됩니다.",
  ][step];
  app.innerHTML = `<div class="sky ${step ? "compact" : ""}"><div class="wrap"><div class="eyebrow"><i></i> ${step ? "COMPANY SETUP" : "NEW GAME"}</div>
    <h1>${title}<span class="cursor"></span></h1><p>${description}</p>
    ${!step && saved ? `<button class="resume" data-do="resume">${icon("save", 16)} ${esc(saved.name)} · ${saved.month}개월 차 ${saved.phase === "end" ? "결과 보기" : "이어하기"} ${icon("arrow", 16)}</button>` : ""}
    </div></div>
    <div class="wrap setup">${steps()}
      ${
        step === 0
          ? `<section class="founders">${founders
              .map(
                (
                  x,
                ) => `<button data-do="pick" data-v="${x.id}" aria-pressed="${a.id === x.id}" class="founder ${a.id === x.id ? "active" : ""}">
        ${portrait(x.id)}<span class="fcontent">
          <span class="level lv${x.id}"><i></i>${x.level}</span>
          <strong>${x.name}</strong><span class="story">${x.story}</span>
          <span class="fund">${coin} ${won(x.cash)}</span></span>
          ${a.id === x.id ? `<i class="checked">${icon("check", 15)}</i>` : ""}</button>`,
              )
              .join("")}</section>`
          : step === 1
            ? businessSetup()
            : companySetup()
      }
      <div class="bottom between ${step === 1 ? "dock" : ""}">${step ? `<button data-do="back" class="secondary">${icon("back")} 이전</button>` : ""}
        <div class="bonus">${step === 0 ? `${icon("bulb", 21)}<div><strong>${a.name}</strong><span>${a.perk}</span></div>` : step === 1 ? `<div id="chosen">${chosen()}</div>` : `<div><strong>${b.name}</strong><span>${markets[cfg.market].name} 본점 · 보유 현금 ${won(a.cash)}</span></div>`}</div>
        <button class="primary" data-do="${step === 2 ? "start" : "next"}">${["직업·사업 선택", "회사 설립으로", "경영 시작"][step]} ${icon("arrow", 20)}</button></div>
    </div>`;
  if (scroll) window.scrollTo(0, 0);
}
function chosen() {
  const b = businesses[cfg.biz];
  return `<strong>${b.name}</strong><span>${b.job} · 기본 원가율 ${b.group.cost}%</span>`;
}
function businessSetup() {
  return `<div class="searchrow"><label>${icon("search")}<input id="query" placeholder="직업이나 사업 검색" value="${esc(query)}" maxlength="32" aria-label="직업이나 사업 검색"></label>
    <select id="group" aria-label="업종 분류"><option value="-1">전체 업종</option>${groups.map((g) => `<option value="${g.id}" ${group === g.id ? "selected" : ""}>${g.name}</option>`).join("")}</select><small id="count"></small></div>
    <section id="businesses" class="businesses"></section>`;
}
function renderJobs() {
  const matches = businesses.filter(
    (b) =>
      (group === -1 || b.group.id === group) &&
      [b.name, b.desc, b.job, b.group.name]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  $("#count").textContent = matches.length + "개 사업";
  $("#businesses").innerHTML =
    matches
      .map(
        (
          b,
        ) => `<button data-do="biz" data-v="${b.id}" class="business ${b.id === cfg.biz ? "active" : ""}" aria-pressed="${b.id === cfg.biz}">
    <span class="between"><small>${b.job}</small>${b.id === cfg.biz ? icon("check") : ""}</span><strong>${b.name}</strong>
    <span>${b.desc}</span><small>기본 고정비 ${b.group.fixed + 130}만 · 원가율 ${b.group.cost}%</small></button>`,
      )
      .join("") || "<p>검색 결과가 없습니다.</p>";
  $("#chosen").innerHTML = chosen();
}
function companySetup() {
  const a = founders[cfg.founder],
    b = businesses[cfg.biz],
    f = forecast(Game.setup(cfg));
  return `<section class="company"><div><label class="inputlabel">회사 이름<input type="text" id="company" maxlength="16" value="${esc(cfg.name)}" placeholder="회사 이름을 지어 주세요"></label>
    <h3>첫 시장 <small>국내 4개 · 해외 10개 도시</small></h3>
    <div class="markets">${markets.map((m) => `<button data-do="market" data-v="${m.id}" aria-pressed="${m.id === cfg.market}" class="${m.id === cfg.market ? "active" : ""}">${m.name}<small>${m.country}</small></button>`).join("")}</div></div>
    <article class="panel">${profile(a.id, b.name, b.job)}<h3>${markets[cfg.market].name} · ${markets[cfg.market].desc}</h3>${pairs(
      [
        ["초기 자금", won(a.cash)],
        ["대표 지분", a.share + "%"],
        ["첫 달 고정비", money(f.fixed)],
        ["첫 달 예상 매출", money(f.sales)],
        ["초기 대출", money(debt(Game.setup(cfg)))],
      ],
    )}
    <p class="dim">${a.perk}</p><p class="dim">${cfg.market >= 4 ? "해외 본점은 국내 대학·정부·R&D 사업에 신청할 수 없습니다." : "한국 본점은 대학·정부 사업과 운영사 추천 R&D에 도전할 수 있습니다."} 모든 수치는 게임 설정입니다.</p></article></section>`;
}
function pairs(list) {
  return `<dl>${list.map(([key, val, cls]) => `<div><dt>${key}</dt><dd class="${cls || ""}">${val}</dd></div>`).join("")}</dl>`;
}
function profile(id, name, sub) {
  return `<div class="profile">${portrait(id, "mini")}<div><strong>${name}</strong><small>${sub}</small></div></div>`;
}

function metrics() {
  return `<div class="meters">${Game.meters
    .map((k) => {
      const val = s[k],
        danger = k === "risk" ? val >= 60 : val < 25;
      return `<div class="${danger ? "red" : k === "risk" ? "gold" : ""}"><span class="between">${Game.labels[k]} <b>${val}</b></span><i><u style="width:${val}%"></u></i></div>`;
    })
    .join("")}</div>`;
}
function chart() {
  const values = [founders[s.founder].cash, ...s.ledger.map((l) => l.closing)];
  if (s.phase === "play" || s.phase === "event") values.push(s.cash);
  const max = Math.max(...values, 300),
    min = Math.min(...values, 0);
  const pts = values
    .map(
      (v, i) =>
        `${(i * 288) / (values.length - 1 || 1)},${Math.round(63 - ((v - min) * 58) / (max - min))}`,
    )
    .join(" ");
  return `<svg viewBox="0 0 288 69" class="chart" role="img" aria-label="창업 후 현금 잔액 추이"><path d="M0 13H288M0 38H288M0 63H288" stroke="#323347" stroke-dasharray="3 3"/><polygon points="0,68 ${pts} 288,68" fill="#ffae5112"/><polyline fill="none" stroke="#ffae51" stroke-width="2.5" points="${pts}"/></svg>`;
}
function panel(f) {
  return `<aside><div class="panel">${profile(s.founder, esc(s.name), businesses[s.biz].name)}
    <small class="eyebrow">보유 현금</small><div class="balance ${s.cash < 0 ? "red" : ""}">${won(s.cash)}</div>${chart()}
    ${pairs([
      ["대출 잔액", money(debt(s))],
      ["전용 사업비", money(s.grant)],
      ["대표 지분", s.share + "%"],
      ["직원 · 진출 도시", s.staff + "명 · " + s.markets.length + "곳"],
    ])}
    <button class="secondary full" data-do="books">${icon("chart")} 재무 장부</button></div><div class="panel"><h3>경영 지표 <small>100점 기준</small></h3>${metrics()}</div></aside>`;
}
function eventView() {
  const [type, title, detail, ref, ...opts] = Game.story(s);
  const last = Game.latest(s);
  return `${last ? `<button data-do="books" class="recap"><strong>${last.m}개월 차 결산</strong> 매출 ${fmt(last.sales)}만 · 본업 이익 <b class="${tone(last.profit)}">${sign(last.profit)}만</b> ${icon("arrow", 16)}</button>` : ""}
    <article class="panel event"><div class="eyebrow">MONTH ${pad(s.month)} <i></i> ${type}</div>
    <h2>${title}</h2><p>${detail}</p>
    <div class="decision">${opts
      .map(
        (
          [name, fx, , follow],
          i,
        ) => `<button data-do="decide" data-v="${i}"><b>${String.fromCharCode(65 + i)}</b>
      <span>${name}<small>${Game.explain(fx)}${follow ? " · 후속 사건" : ""}</small></span>${icon("arrow", 18)}</button>`,
      )
      .join("")}</div>
    ${ref != null ? `<button data-do="library" data-v="${ref}" class="caseLink">${icon("book", 16)} 연결된 실패 사례 · ${Stories.sources[ref][0]} ${icon("out", 14)}</button>` : ""}</article>`;
}
function moves() {
  return `<div class="panel moves"><div class="between"><h3>이번 달의 행동</h3><b class="gold">남은 행동 ${s.ap} / 2</b></div>
    <div class="tabs">${["영업·운영", "조직·관리", "자금 조달", "시장 진출"].map((t, i) => `<button data-do="tab" data-v="${i}" class="${i === tab ? "selected" : ""}">${t}</button>`).join("")}</div>
    ${tab === 2 ? "<small>심사 실패 시 3개월 뒤 재도전합니다. 전용 사업비는 품질·홍보·법무에 자동 사용됩니다. 신주 발행 시 기존 지분이 희석됩니다.</small>" : tab === 3 ? `<small>진출 도시 · ${s.markets.map((id) => markets[id].name).join(" / ")}<br>판로는 서울 매출 배율 기준 가산점입니다. 3개 도시부터 다도시 성장 목표로 전환합니다.</small>` : ""}
    <div class="actions">${Game.options(s)
      .filter((o) => o.tab === tab)
      .map(
        (
          o,
        ) => `<button data-do="action" data-v="${o.id}" ${o.reason ? "disabled" : ""}><strong>${o.name}</strong>
    <small>${o.desc}</small><span>${o.reason || Game.explain(o.fx) || "행동 1회 사용"}</span></button>`,
      )
      .join("")}</div>
    </div>`;
}
function monthly(f) {
  return `<div class="panel monthly"><div class="between"><h3>월말 예상 <small>주문 변동 ±20%</small></h3><button class="sub" data-do="books">내역 ${icon("arrow", 14)}</button></div>
    <dl class="estimate"><div><dt>매출</dt><dd>${fmt(f.sales)}만</dd></div><div><dt>본업 이익</dt><dd class="${tone(f.profit)}">${sign(f.profit)}만</dd></div>
    <div><dt>월말 잔액</dt><dd class="${tone(f.closing)}">${fmt(f.closing)}만</dd></div></dl>
    ${f.potential > f.capacity ? '<small class="red">처리 한도를 넘길 수 있습니다. 채용을 검토하세요.</small>' : ""}
    ${f.closing < 0 ? '<small class="red">자금 부족 예상 · 결산 후 비상 협상 가능</small>' : ""}
    ${s.phase === "play" ? `<button data-do="settle" class="primary full">${s.month}개월 차 결산 ${icon("arrow")}</button>` : ""}</div>`;
}
function emergency() {
  return `<article class="panel event"><div class="eyebrow red">CASH CRISIS</div><h2>지금 ${money(-s.cash)}이 부족합니다</h2><p>결제일이 지났습니다. 필요한 만큼 자금을 구하면 경영을 계속할 수 있습니다. 각 방법은 한 번뿐입니다.</p>
    <div class="notice">${esc(s.report)}</div>
    <div class="decision">${
      Game.lifelines(s)
        .map(
          ([id, name, n, , , chance, desc]) =>
            `<button data-do="rescue" data-v="${id}"><span>${name} · ${money(n)}${chance > 0 && chance < 100 ? " (" + chance + "%)" : ""}<small>${desc}</small></span>${icon("arrow")}</button>`,
        )
        .join("") || "<p>더 이상 확보할 자금이 없습니다. 파산 신청을 검토하세요.</p>"
    }</div>
    <button data-do="bankrupt" class="secondary red full">법인파산 신청 검토</button></article>`;
}
function goals() {
  return `<div class="targets">${Game.targets(s)
    .map(
      ([title, value, ok]) =>
        `<div class="between"><b class="${ok ? "green" : "dim"}">${ok ? "✓" : "○"} ${title}</b> <span>${value}</span></div>`,
    )
    .join("")}</div>`;
}
function ending() {
  const tips = {
    "팀 해체":
      "직원과 동업자가 모두 떠났습니다. 주문을 감당할 수 있는 선에서 받고, 낮아진 팀 신뢰를 회복할 시간을 확보하세요.",
    "대표 번아웃":
      "회사를 돌보느라 정작 대표가 쓰러졌습니다. 직접 영업과 외주를 줄이고, 쉬는 날을 남겨 보세요.",
    "영업 중단":
      "누적된 법적 위험이 한계에 닿았습니다. 계약과 허가를 확인할 시간을 매달 확보해 보세요.",
    "법인파산 신청":
      "채무와 자산 내역을 정리해 신청서를 접수했습니다. 법원의 심사와 파산선고 여부, 이후 절차는 시뮬레이션 범위 밖입니다.",
    "자진 철수":
      "남은 대출을 정리하고 사업을 접기로 했습니다. 실제 청산 절차나 잔여재산 배분은 포함하지 않습니다.",
    "36개월 생존": "36개월 동안 회사를 지켰습니다. 다음 도전에서는 아래의 미달 목표를 확인해 보세요.",
    "다도시 성장 성공": "세 곳 이상의 시장에서 수익과 운영 안정성을 모두 확보했습니다.",
    "독립 경영 성공": "대표 지분을 지키고 반복해서 이익을 내는 회사를 만들었습니다.",
  };
  const worst = [...s.ledger].sort((a, b) => a.profit - b.profit)[0];
  const refs = [...new Set(s.log.map((r) => r.ref).filter((x) => x != null))];
  return `<div class="panel event ending"><div class="eyebrow">RUN REPORT / ${pad(s.month)}M</div><h2>${esc(s.reason)}</h2><p>${tips[s.reason]}</p>
    ${pairs([["누적 본업 이익", money(s.profitSum)], ["비상 협상", s.bridge + "회"], ["미회수 매출", money(s.due)], ...(worst ? [["최저 본업 이익", worst.m + "개월 차 · " + money(worst.profit)]] : [])])}
    <h3>성공 조건 복기</h3>${goals()}
    <div class="refs">${refs.map((i) => `<button class="sub" data-do="library" data-v="${i}">${icon("book", 14)} ${Stories.sources[i][0]}</button>`).join("")}</div>
    <div class="between"><button class="secondary" data-do="retry">같은 조건 재도전</button><button class="primary" data-do="home">새 게임 ${icon("arrow")}</button></div></div>`;
}
function gameView(top = false) {
  nav();
  const f = forecast(s),
    ended = s.phase === "end",
    crisis = s.phase === "crisis";
  const city = markets[s.markets[0]];
  app.innerHTML = `<div class="sky playhead"><div class="wrap between"><div>
    <div class="eyebrow">MONTH ${pad(s.month)} / 36</div><h1>${esc(s.name)}</h1>
    <small>${icon("pin", 15)} ${city.name} · ${businesses[s.biz].job} ${!ended && !crisis ? " · 시장 수요 " + s.mood + "%" : ""}</small></div>
    <div class="quick"><button class="secondary" data-do="goal">${icon("flag")} 성공 조건</button><button class="secondary" data-do="log">${icon("clock")} 경영 기록</button></div></div></div>
    <div class="wrap board">${panel(f)}<div class="workspace">
    ${ended ? ending() : crisis ? emergency() : `${s.phase === "event" ? eventView() : `<div class="notice" role="status">${esc(s.report)}</div>${moves()}`}${monthly(f)}`}
    <div class="between"><small>${storageOk ? "이 기기에 자동 저장됨" : "자동 저장 불가 · 창을 닫으면 기록이 사라집니다."}</small>${s.phase === "play" ? '<button class="sub" data-do="quit">사업 정리</button>' : ""}</div>
    </div></div>`;
  if (top) window.scrollTo(0, 0);
}
function books() {
  const f = forecast(s);
  const future = ["play", "event"].includes(s.phase);
  modal(
    "재무 장부",
    `<div class="ledger">${
      future
        ? `<h3>${s.month}개월 차 전망</h3>
    ${pairs([
      ["주문 예상 / 처리 한도", money(f.potential) + " / " + money(f.capacity)],
      ["매출 / 실제 입금 예상", money(f.sales) + " / " + money(f.received)],
      ["매출원가", money(f.costs)],
      ["고정비 / 급여", money(f.fixed) + " / " + money(f.wage)],
      ["상환 원금 / 이자", money(f.principal) + " / " + money(f.interest)],
      ["이미 쓴 운영·사건 비용", money(s.spent)],
      ["본업 이익 예상", money(f.profit), tone(f.profit)],
      ["월말 잔액 예상", money(f.closing), tone(f.closing)],
    ])}`
        : ""
    }
    <h3>자금 현황</h3>${pairs([
      ["현금 / 사업비", money(s.cash) + " / " + money(s.grant)],
      ["남은 사비", money(s.reserve)],
      ["받을 돈", money(s.due)],
      ["대출 원금", money(debt(s))],
      ["누적 본업 이익", money(s.profitSum)],
    ])}
    ${s.loans.map((l) => `<p>${esc(l.name)} · ${money(l.left)} / ${l.months}개월 남음 · 월 ${(l.rate * 100).toFixed(1)}%<br>다음 원금 ${money(Game.service(l).principal)} + 이자 ${money(Game.service(l).interest)}</p>`).join("")}
    <h3>월별 결산 <small>단위 만 원</small></h3>${
      s.ledger
        .slice()
        .reverse()
        .map(
          (r) =>
            `<details><summary>${pad(r.m)}개월 차　매출 ${fmt(r.sales)}　이익 ${sign(r.profit)}　잔액 ${fmt(r.closing)}</summary>${pairs(
              [
                ["시작 잔액", fmt(r.start)],
                ["매출 입금", sign(r.received)],
                ["원가", sign(-r.costs)],
                ["고정비와 급여", sign(-r.fixed - r.wage)],
                ["원리금", sign(-r.interest - r.principal)],
                ["사건·행동 비용", sign(-r.spent)],
                ["일회성 수입", sign(r.extra)],
                ["대출·투자·조기 상환", sign(r.capital)],
                ["비상 조달", sign(r.rescue || 0)],
                ["월말 잔액", fmt(r.closing)],
              ],
            )}</details>`,
        )
        .join("") || "<p>결산한 달이 없습니다.</p>"
    }
    <p class="dim">본업 이익에는 미수 매출이 포함되며, 일회성 수입과 자본 조달은 제외됩니다. 잔액은 실제 입출금으로 계산합니다. 세금, 감가상각과 실제 법률 절차는 생략했습니다.</p></div>`,
  );
}
function confirmAction(title, text, id, label) {
  modal(
    title,
    `<p>${text}</p><div class="between"><button data-do="dismiss" class="secondary">돌아가기</button><button data-do="${id}" class="primary">${label}</button></div>`,
  );
}
function redraw(top = false) {
  if (s) {
    save();
    gameView(top);
  } else {
    setupView(top);
    if (step === 1) renderJobs();
  }
}
function start(seed) {
  s = Game.setup({ ...cfg, seed });
  tab = 0;
  redraw(true);
}
document.addEventListener("input", (e) => {
  if (e.target.id === "query") {
    query = e.target.value;
    renderJobs();
  }
  if (e.target.id === "company") cfg.name = e.target.value;
});
document.addEventListener("change", (e) => {
  if (e.target.id === "group") {
    group = Number(e.target.value);
    renderJobs();
  }
});
document.addEventListener("click", (e) => {
  const button = e.target.closest("[data-do]");
  if (!button || button.disabled) return;
  const cmd = button.dataset.do,
    v = button.dataset.v,
    i = Number(v);
  if (cmd !== "audio") beep(["start", "settle", "closeMonth", "next"].includes(cmd));
  if (dialog.open && cmd !== "library") dialog.close();
  switch (cmd) {
    case "home":
      s = null;
      step = 0;
      query = "";
      group = -1;
      return redraw(true);
    case "audio":
      sound = !sound;
      beep();
      try {
        localStorage.setItem("runway-audio", JSON.stringify(sound));
      } catch {}
      nav();
      return notify(sound ? "효과음 켜짐" : "효과음 꺼짐");
    case "dismiss":
      return;
    case "library":
      return library(v);
    case "help":
      return modal("게임 방법", guide);
    case "resume":
      s = saved;
      tab = 0;
      return redraw(true);
    case "step":
      step = i;
      return redraw(true);
    case "pick":
      cfg.founder = i;
      break;
    case "dice": {
      const [key, n] = [
        ["founder", founders.length],
        ["biz", businesses.length],
        ["market", markets.length],
      ][step];
      cfg[key] = (cfg[key] + 1 + Math.floor(Math.random() * (n - 1))) % n;
      if (step === 1) {
        query = "";
        group = -1;
        redraw();
        $(".business.active").scrollIntoView({ block: "center" });
        return;
      }
      break;
    }
    case "back":
      step--;
      return redraw(true);
    case "next":
      step++;
      return redraw(true);
    case "biz":
      cfg.biz = i;
      return renderJobs();
    case "market":
      cfg.market = i;
      break;
    case "start":
      if (!cfg.name.trim()) {
        $("#company").focus();
        return notify("회사 이름을 입력하세요.");
      }
      if (saved)
        return confirmAction(
          "새 회사를 시작할까요?",
          "기존에 저장한 " + esc(saved.name) + "의 기록이 새 게임으로 대체됩니다.",
          "create",
          "새로 시작",
        );
      return start();
    case "create":
      return start();
    case "retry":
      cfg = { name: s.name, biz: s.biz, market: s.markets[0], founder: s.founder };
      return start(s.initialSeed);
    case "books":
      return books();
    case "log":
      return modal(
        "경영 기록",
        `<div class="timeline">${s.log
          .slice()
          .reverse()
          .map(
            (r) =>
              `<div><small>${pad(r.m)}개월 차</small><p>${esc(r.line)}</p>${r.ref != null ? `<button data-do="library" data-v="${r.ref}" class="sub">${icon("book", 14)} ${Stories.sources[r.ref][0]}</button>` : ""}</div>`,
          )
          .join("")}</div>`,
      );
    case "goal":
      return modal(
        "36개월 차 성공 조건",
        `<p>마지막 결산에서 아래 조건을 모두 달성하세요. 3개 도시에 진출하면 다도시 성장 경로로 바뀝니다.</p>${goals()}`,
      );
    case "decide":
      Game.choose(s, i);
      tab = 0;
      return redraw(true);
    case "tab":
      tab = i;
      break;
    case "action":
      if (Game.action(s, v)) {
        redraw();
        if (innerWidth < 800) notify(s.report);
        return;
      }
      return;
    case "settle":
      if (s.ap)
        return confirmAction(
          "이번 달을 마칠까요?",
          `행동 ${s.ap}회가 남았습니다. 바로 결산하면 체력을 ${s.ap * 3} 회복합니다.`,
          "closeMonth",
          "지금 결산",
        );
      Game.closeMonth(s);
      return redraw(true);
    case "closeMonth":
      Game.closeMonth(s);
      return redraw(true);
    case "rescue":
      Game.rescue(s, v);
      return redraw(true);
    case "bankrupt":
      return confirmAction(
        "법인파산 신청",
        `신청 사유는 지급 자금 ${money(-s.cash)} 부족입니다. 대출 원금 ${money(debt(s))}, 미수금 ${money(s.due)}과 채권자 목록을 정리했습니다. 신청서를 접수하면 게임이 끝납니다. 실제 파산선고와 채무 처리에는 별도 판단이 필요합니다.`,
        "file",
        "신청서 접수",
      );
    case "file":
      Game.rescue(s, "file");
      return redraw(true);
    case "quit":
      if (s.cash < debt(s))
        return notify("대출을 모두 갚을 현금이 부족합니다. 월말 결산 후 비상 협상을 확인하세요.");
      return confirmAction(
        "사업을 정리할까요?",
        `대출 원금 ${money(debt(s))}을 상환하고 이번 경영을 마칩니다.`,
        "retire",
        "자진 철수",
      );
    case "retire":
      Game.quit(s);
      return redraw(true);
    default:
      return;
  }
  redraw();
});
redraw();

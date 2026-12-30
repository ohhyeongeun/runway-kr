"use strict";
const Game = ((D, S) => {
  const rounds = 36;
  const clamp = (n, max = 100) => Math.min(max, Math.max(0, n));
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const formatter = new Intl.NumberFormat("ko-KR");
  const money = (n) => formatter.format(n) + "만 원";
  const labels = {
    cash: "현금",
    team: "팀 신뢰",
    quality: "품질",
    rep: "평판",
    demand: "수요",
    energy: "체력",
    risk: "법적 위험",
    staff: "직원",
    margin: "마진",
    delay: "입금 이월",
    edge: "교내 가산점",
    grant: "사업비",
    reserve: "사비",
    share: "지분",
    overhead: "월 고정비",
    alone: "공동창업자 이탈",
  };
  const meters = ["demand", "quality", "rep", "team", "energy", "risk"];
  function rand(s) {
    s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0;
    return s.seed / 4294967296;
  }
  const debt = (s) => sum(s.loans.map((l) => l.left));
  const latest = (s) => s.ledger.at(-1);
  const loan = (name, left, months, rate) => ({ name, left, months, rate });
  const service = (l) => ({
    interest: Math.round(l.left * l.rate),
    principal: Math.ceil(l.left / l.months),
  });
  const group = (s) => D.businesses[s.biz].group;
  function setup({ founder = 0, biz = 0, market = 0, name = "새벽상사", seed = Date.now() } = {}) {
    const a = D.founders[founder],
      g = D.businesses[biz].group,
      m = D.markets[market];
    const s = {
      founder,
      biz,
      name: name.trim().slice(0, 16) || "새벽상사",
      markets: [market],
      seed: seed >>> 0,
      initialSeed: seed >>> 0,
      month: 1,
      ap: 2,
      used: [],
      cash: a.cash,
      startCash: a.cash,
      reserve: a.reserve,
      share: a.share,
      overhead: 0,
      staff: 0,
      grant: 0,
      edge: 0,
      margin: founder === 4 ? 4 : 0,
      delay: 0,
      due: 0,
      alone: 0,
      demand: 12 + m.demand + (founder === 2 ? 12 : founder === 4 ? 8 : 0),
      quality: 31 + (founder === 1 ? 12 : 0),
      energy: 83,
      rep: 30 + (founder === 3 ? 12 : 0),
      team: 68,
      risk: g.risk + m.risk,
      loans: founder === 5 ? [loan("기존 사업 대출", 2400, 18, 0.009)] : [],
      event: "intro",
      queue: [],
      seen: [],
      pack: [],
      log: [],
      ledger: [],
      done: [],
      attempts: {},
      phase: "event",
      reason: "",
      mood: 100,
      independent: 0,
      spent: 0,
      other: 0,
      capital: 0,
      profitSum: 0,
      report: "",
      rescued: [],
      bridge: 0,
      streak: 0,
    };
    log(s, a.name + " · " + m.name + "에서 첫 영업을 시작했다.");
    return s;
  }
  function log(s, line, ref = null) {
    s.log.push({ m: s.month, line, ref });
    s.report = line;
  }
  function apply(s, fx) {
    for (const [k, v] of Object.entries(fx)) {
      s[k] += v;
      if (meters.includes(k)) s[k] = clamp(s[k]);
      if (k === "cash") {
        if (v < 0) s.spent -= v;
        else s.other += v;
      }
      if (k === "margin") s.margin = Math.min(10, Math.max(-16, s.margin));
    }
  }
  function explain(fx) {
    return Object.entries(fx)
      .filter(([k, v]) => labels[k] && v)
      .map(
        ([k, v]) =>
          labels[k] +
          " " +
          (v > 0 ? "+" : "") +
          formatter.format(v) +
          (["cash", "grant", "reserve", "overhead"].includes(k)
            ? "만"
            : ["margin", "delay", "edge", "share"].includes(k)
              ? "%"
              : ""),
      )
      .join(" · ");
  }
  function schedule(s, event, after = 2) {
    if (!s.queue.some((x) => x.id === event)) s.queue.push({ id: event, due: s.month + after });
  }
  function nextStory(s) {
    const m = s.month;
    if (m === 2) return "job";
    if (m === 3) return "partner";
    if (m === 4) return "sector";
    if (m === 12 || m === 24) return "annual";
    if (s.risk >= 68 && s.event !== "lawsuit") return "lawsuit";
    if (!s.alone && s.team <= 26 && !s.seen.includes("split")) return "split";
    if (s.founder === 2 && !s.independent && m % 6 === 0 && s.streak < 3) return "board";
    const next = s.queue.findIndex((x) => x.due <= m);
    if (next >= 0) return s.queue.splice(next, 1)[0].id;
    if (!s.pack.length) s.pack = [...S.regular];
    if (!s.staff && s.pack.length === 1 && s.pack[0] === "veteran") s.pack = [...S.regular];
    let pick = Math.floor(rand(s) * s.pack.length);
    while (
      s.pack.length > 1 &&
      ((s.pack[pick] === s.event && s.pack.length > 2) || (s.pack[pick] === "veteran" && !s.staff))
    )
      pick = (pick + 1) % s.pack.length;
    return s.pack.splice(pick, 1)[0];
  }
  function story(s) {
    return S.read(s, D.businesses[s.biz]);
  }
  function choose(s, i) {
    if (s.phase !== "event" || !Number.isInteger(i) || i < 0) return false;
    const [type, title, , ref, ...opts] = story(s),
      opt = opts[i];
    if (!opt) return false;
    const [label, fx, feedback, follow] = opt;
    apply(s, fx);
    if (follow) schedule(s, follow);
    if (s.alone) s.queue = s.queue.filter((x) => x.id !== "split");
    s.seen.push(s.event);
    s.phase = "play";
    log(s, title + " → " + label + " · " + feedback + " (" + explain(fx) + ")", ref);
    return true;
  }
  function forecast(s, variation = 1) {
    const main = D.markets[s.markets[0]],
      g = group(s);
    const expansion = s.markets.slice(1).map((id) => D.markets[id]);
    const overhead = sum(expansion.map((x) => Math.round(165 * x.rent)));
    const scale = main.sales + (s.founder === 2 ? 0.3 : 0) + sum(expansion.map((x) => x.sales * 0.32));
    const capacity = Math.round(((s.alone ? 1160 : 1610) + s.staff * 970) * main.sales);
    const potential = Math.round(
      ((s.demand + 4) *
        (12.6 + g.cost * 0.17) *
        (0.36 + s.quality * 0.009) *
        (0.65 + s.rep * 0.006) *
        scale *
        variation *
        s.mood) /
        100,
    );
    const sales = Math.min(potential, capacity);
    const costs = Math.round((sales * clamp(g.cost - s.margin, 85)) / 100);
    const fixed =
      Math.round(
        main.rent *
          (g.fixed +
            130 +
            (s.founder === 2 && !s.independent ? 480 : 0) -
            (s.founder === 0 && s.month <= 6 ? 140 : 0)),
      ) +
      overhead +
      s.overhead;
    const wage = Math.round(s.staff * 320 * main.rent);
    const interest = sum(s.loans.map((l) => service(l).interest)),
      principal = sum(s.loans.map((l) => service(l).principal));
    const delay = Math.round((sales * s.delay) / 100),
      received = sales - delay + s.due;
    const net = sales - costs - fixed - wage - interest;
    const profit = net - s.spent; // One-off receipts, grants and financing do not count towards goals.
    const change = received - costs - fixed - wage - interest - principal;
    return {
      sales,
      capacity,
      potential,
      costs,
      fixed,
      wage,
      interest,
      principal,
      delay,
      received,
      net,
      profit,
      change,
      closing: s.cash + change,
    };
  }
  function options(s) {
    const a = s.founder,
      m = s.month,
      f = forecast(s);
    const used = (k) => s.done.includes(k);
    const lists = [];
    function add(id, tab, name, desc, fx = {}, block = "", extra = {}) {
      const cost = Math.max(0, -(fx.cash || 0));
      const credit = ["build", "ads", "legal"].includes(id) ? Math.min(cost, s.grant) : 0;
      const effects = { ...fx };
      if (credit) {
        effects.cash += credit;
        effects.grant = -credit;
      }
      let reason =
        block || (s.used.includes(id) ? "이번 달 실행 완료" : !s.ap ? "행동을 모두 사용함" : "");
      if (!reason && s.cash < cost - credit && cost > credit) reason = "현금 부족";
      lists.push({ id, tab, name, desc, fx: effects, reason, credit, ...extra });
    }
    add("sales", 0, "직접 영업", "첫 주문과 재계약을 확보한다.", {
      demand: 13 + (a === 3 ? 2 : 0),
      energy: -7,
    });
    add("build", 0, "품질 개선", "제품과 서비스의 완성도를 높인다.", {
      cash: a === 1 ? -120 : -170,
      quality: 13,
      energy: -3,
    });
    add("ads", 0, "고객 캠페인", "신규 고객을 모으고 평판을 쌓는다.", {
      cash: -250,
      demand: 8,
      rep: 10,
    });
    add("legal", 0, "법무 점검", "계약과 영업 요건을 외부에서 검토한다.", {
      cash: -145,
      risk: a === 5 ? -38 : -26,
      rep: 3,
    });
    add("focus", 0, "고객 인터뷰", "문제를 파악하고 구매 전환을 높인다.", {
      quality: 5,
      rep: 5,
      demand: 4,
      energy: -5,
    });
    add("contract", 0, "단기 외주 수주", "대표가 본업을 잠시 내려놓고 현금을 번다.", {
      cash: 370,
      energy: -17,
      quality: -4,
      team: -4,
    });
    add("meet", 1, "팀 회의", "업무 범위와 근무 일정을 다시 맞춘다.", {
      team: 24,
      energy: 5,
      risk: -3,
    });
    add("rest", 1, "대표 휴식", "긴급 연락만 받고 잠을 보충한다.", { energy: 36, team: 4 });
    add(
      "hire",
      1,
      "직원 채용",
      "처리 한도 +" +
        money(Math.round(970 * D.markets[s.markets[0]].sales)) +
        " · 월 급여 +" +
        money(Math.round(320 * D.markets[s.markets[0]].rent)),
      { cash: -190, staff: 1, team: 6 },
      s.staff >= 6 ? "직원 6명 한도" : "",
    );
    add(
      "reduce",
      1,
      "인력 감축",
      "급여를 낮추지만 업무 부담이 커진다.",
      { cash: -380, staff: -1, team: -15, risk: 7 },
      !s.staff ? "고용한 직원 없음" : "",
    );
    add(
      "procure",
      1,
      "장기 공급 계약",
      "원가율을 영구적으로 3%p 절감한다.",
      { cash: -480, margin: 3, risk: 7 },
      s.margin > 7 ? "추가 할인 한도 도달" : "",
    );
    const allowed = s.markets[0] < 4;
    function fund(id, name, desc, amount, p, share = 0, lock = "", grant = false) {
      const chance = Math.round(clamp(p, 90));
      const required = used(id)
        ? "이미 유치 완료"
        : s.attempts[id] > m
          ? s.attempts[id] + "개월 차에 재신청"
          : lock;
      add(
        id,
        2,
        name,
        desc + " · 선정 " + chance + "%" + (share ? " · 신주 " + share + "%" : ""),
        { energy: -5 },
        required,
        { chance, amount, dilution: share, restricted: grant },
      );
    }
    fund(
      "college",
      "대학 창업지원단",
      "전용 사업비 900만",
      900,
      (a === 0 ? 70 : 32) + s.edge + s.rep * 0.2,
      0,
      !allowed ? "한국 본점 전용" : m > 6 ? "6개월 차에 마감" : "",
      true,
    );
    fund(
      "state",
      "정부 초기 사업화",
      "전용 사업비 2,000만",
      2000,
      11 + s.quality * 0.31 + s.rep * 0.18 - s.risk * 0.14,
      0,
      !allowed ? "한국 본점 전용" : m > 12 ? "12개월 차에 마감" : "",
      true,
    );
    fund(
      "ac",
      "액셀러레이터",
      "투자 2,500만 + 멘토링",
      2500,
      14 + s.quality * 0.4 + s.team * 0.13 - s.risk * 0.2,
      10,
    );
    fund(
      "angel",
      "엔젤 투자자",
      "투자 1,800만",
      1800,
      17 + s.demand * 0.3 + s.rep * 0.36 - s.risk * 0.22,
      9,
    );
    fund(
      "tips",
      "운영사 추천 R&D",
      "전용 사업비 3,000만",
      3000,
      12 + s.quality * 0.44,
      0,
      !allowed
        ? "한국 본점 전용"
        : !used("ac")
          ? "액셀러레이터 투자 필요"
          : s.quality < 55
            ? "품질 55 필요"
            : "",
      true,
    );
    fund(
      "cvc",
      "기업 전략 투자",
      "투자 6,000만 + 판로",
      6000,
      5 + s.rep * 0.35 + s.demand * 0.3 - s.risk * 0.22,
      20,
      s.rep < 50 ? "평판 50 필요" : f.sales < 900 ? "예상 매출 900만 필요" : "",
    );
    if (a === 2)
      add(
        "spin",
        2,
        "계열 분리 협상",
        "그룹 비용과 이사회 심사 해제 · 성과 지분 +8%p",
        { cash: -4800, share: 8, rep: -12, independent: 1 },
        s.independent ? "이미 독립" : m < 7 ? "7개월 차부터 가능" : "",
      );
    add(
      "bank",
      2,
      "은행 운전자금",
      "3,000만 · 월 0.7% · 18개월 원금 균등",
      {},
      s.loans.some((x) => x.name === "운전자금")
        ? "기존 운전자금 상환 중"
        : s.rep < 35 || s.risk >= 60
          ? "평판 35 이상, 법적 위험 60 미만 필요"
          : "",
    );
    add(
      "pay",
      2,
      "대출 일괄 상환",
      "남은 원금을 전부 갚는다.",
      {},
      !debt(s) ? "대출 없음" : s.cash < debt(s) ? "현금 부족" : "",
    );
    for (const x of D.markets) {
      if (s.markets.includes(x.id)) continue;
      add(
        "city" + x.id,
        3,
        x.name + " · " + x.country,
        "판로 +" + Math.round(32 * x.sales) + "%p · 월 고정비 +" + money(Math.round(165 * x.rent)),
        { cash: -Math.round(1250 * x.rent), risk: 6 + x.risk, demand: 5, team: -5 },
        s.markets.length >= 5
          ? "5개 도시 한도"
          : !s.staff
            ? "직원 1명 이상 필요"
            : s.rep < 45
              ? "평판 45 필요"
              : "",
        { market: x.id },
      );
    }
    return lists;
  }
  function financing(s, n) {
    s.cash += n;
    s.capital += n;
  }
  function action(s, id) {
    if (s.phase !== "play" || !s.ap) return false;
    const o = options(s).find((x) => x.id === id);
    if (!o || o.reason) return false;
    s.ap--;
    s.used.push(id);
    apply(s, o.fx);
    let line = explain(o.fx);
    if (id === "spin") {
      s.share = +s.share.toFixed(2);
      line = "그룹 비용과 이사회 심사를 해제했다. " + line;
    }
    if (o.chance !== undefined) {
      s.attempts[id] = s.month + 3;
      if (rand(s) * 100 < o.chance) {
        s.done.push(id);
        if (o.restricted) {
          s.grant += o.amount;
          schedule(s, "audit", 3);
        } else {
          financing(s, o.amount);
          s.share = +(s.share * (1 - o.dilution / 100)).toFixed(2);
          schedule(s, "vc", 3);
          if (id === "ac") apply(s, { quality: 6, team: 5 });
          if (id === "cvc") apply(s, { demand: 12, risk: 9 });
        }
        line =
          money(o.amount) +
          (o.restricted
            ? " 사업비 선정. 품질·홍보·법무에 자동 사용."
            : " 투자 유치. 남은 지분 " + s.share + "%.");
      } else line = "심사 탈락. 3개월 후 다시 시도할 수 있다.";
    } else if (id === "bank") {
      financing(s, 3000);
      s.loans.push(loan("운전자금", 3000, 18, 0.007));
      line = "3,000만 원 입금. 이번 달부터 분할 상환.";
    } else if (id === "pay") {
      line = money(debt(s)) + " 상환 완료";
      financing(s, -debt(s));
      s.loans = [];
    } else if (o.market != null) {
      s.markets.push(o.market);
      schedule(s, "abroad", 2);
    }
    log(s, o.name + " · " + line);
    return true;
  }
  function finish(s, reason) {
    s.phase = "end";
    s.reason = reason;
    log(s, "경영 종료 · " + reason);
  }
  function targets(s) {
    const f = forecast(s);
    const sales = Math.round(sum(s.ledger.slice(-6).map((l) => l.sales)) / 6);
    const expansion = s.markets.length >= 3;
    return [
      ["최근 6개월 연속 흑자", s.streak + "개월", s.streak >= 6],
      ["누적 본업 이익 1억 4,000만 원", money(s.profitSum), s.profitSum >= 14000],
      [
        "부채를 뺀 현금이 고정비와 급여 6개월분 이상",
        money(s.cash - debt(s)) + " / " + money(6 * (f.fixed + f.wage)),
        s.cash - debt(s) >= 6 * (f.fixed + f.wage),
      ],
      ["품질·평판 각 80 이상", s.quality + " · " + s.rep, s.quality >= 80 && s.rep >= 80],
      ["팀 신뢰 65 이상, 법적 위험 25 이하", s.team + " · " + s.risk, s.team >= 65 && s.risk <= 25],
      [
        expansion
          ? "3개 이상 도시, 최근 6개월 평균 매출 3,400만 원"
          : "지분 50% 이상, 최근 6개월 평균 매출 2,200만 원",
        s.share + "% · " + money(sales),
        expansion ? sales >= 3400 : s.share >= 50 && sales >= 2200,
      ],
    ];
  }
  function advance(s) {
    if (s.risk >= 100) return finish(s, "영업 중단");
    if (!s.energy) return finish(s, "대표 번아웃");
    if (!s.team) return finish(s, "팀 해체");
    if (s.month === rounds) {
      const victory = targets(s).every((x) => x[2]);
      return finish(
        s,
        victory ? (s.markets.length >= 3 ? "다도시 성장 성공" : "독립 경영 성공") : "36개월 생존",
      );
    }
    s.month++;
    s.ap = 2;
    s.used = [];
    s.spent = s.other = s.capital = 0;
    s.mood = [75, 88, 97, 100, 105, 115, 125][Math.floor(rand(s) * 7)];
    s.event = nextStory(s);
    s.phase = "event";
  }
  function closeMonth(s) {
    if (s.phase !== "play") return false;
    const f = forecast(s, 0.8 + rand(s) * 0.4);
    const row = {
      m: s.month,
      start: s.startCash,
      spent: s.spent,
      extra: s.other,
      capital: s.capital,
      ...f,
    };
    s.ledger.push(row);
    s.cash = f.closing;
    s.due = f.delay;
    s.delay = 0;
    for (const l of s.loans) {
      l.left -= service(l).principal;
      l.months--;
    }
    s.loans = s.loans.filter((l) => l.left > 0);
    s.profitSum += f.profit;
    s.streak = f.profit > 0 ? s.streak + 1 : 0;
    const overload = f.potential > f.capacity;
    apply(s, {
      demand: -Math.floor(6 + rand(s) * 6) - (s.quality < 42 ? 2 : 0) - (s.rep < 25 ? 2 : 0),
      quality: -3 - (s.team < 30 ? 2 : 0),
      rep: -(overload ? 6 : 3),
      team: -3 - Math.floor(s.staff / 2) - (overload ? 3 : 0) - (s.energy < 25 ? 3 : 0),
      energy: -5 - (overload ? 3 : 0) - (s.alone ? 2 : 0) + s.ap * 3,
      risk: 2 + Math.floor(rand(s) * 4) + s.markets.length - 1,
    });
    s.startCash = s.cash;
    log(
      s,
      "월말 · 매출 " +
        money(f.sales) +
        " / 본업 이익 " +
        money(f.profit) +
        " / 잔액 " +
        money(s.cash) +
        (overload ? " · 처리 한도 초과로 평판과 신뢰 하락" : ""),
    );
    if (s.cash < 0) {
      s.phase = "crisis";
      s.bridge++;
    } else advance(s);
    return true;
  }
  function lifelines(s) {
    return [
      ["self", "대표의 남은 사비", s.reserve, 0, 0, 0, "보유 사비를 모두 출자한다."],
      [
        "family",
        "누나에게 부탁한다",
        550,
        8,
        0,
        100,
        "무이자 · 8개월 분할 상환. 가족에게 사업 상황을 공개한다.",
      ],
      [
        "friend",
        "오랜 친구에게 전화한다",
        900,
        10,
        0.004,
        clamp(Math.round(s.rep * 0.7 + 29), 93),
        "월 0.4% · 10개월 분할 상환. 거절당해도 다시 부탁할 수 없다.",
      ],
      [
        "mentor",
        "전 직장 선배를 찾아간다",
        1600,
        12,
        0.009,
        clamp(Math.round(s.team * 0.5 + 22), 85),
        "월 0.9% · 12개월 분할 상환. 소개해 준 동료의 신뢰가 걸려 있다.",
      ],
      [
        "factor",
        "미수금을 할인해 판다",
        Math.floor(s.due * 0.85),
        0,
        0,
        100,
        "다음 달 입금액을 15% 할인해 현금화한다.",
      ],
      ["cut", "비상 구조조정을 한다", 1150, 0, 0, 100, "보증금 회수. 수요 −15, 팀 신뢰 −20, 품질 −10."],
    ].filter(([id, , n]) => n > 0 && !s.rescued.includes(id));
  }
  function rescue(s, id) {
    if (s.phase !== "crisis") return false;
    if (id === "file") {
      finish(s, "법인파산 신청");
      return true;
    }
    const op = lifelines(s).find((x) => x[0] === id);
    if (!op) return false;
    const [, title, n, months, rate, chance] = op;
    s.rescued.push(id);
    if (chance && rand(s) * 100 >= chance) {
      log(s, title + " · 거절당했다. 다른 방법을 찾아야 한다.");
      return true;
    }
    if (months)
      s.loans.push(loan({ family: "누나", friend: "친구", mentor: "선배" }[id], n, months, rate));
    if (id === "self") s.reserve = 0;
    if (id === "factor") s.due = 0;
    if (id === "cut") apply(s, { demand: -15, team: -20, quality: -10 });
    if (id === "mentor") apply(s, { team: -7 });
    s.cash += n;
    s.startCash = s.cash;
    const row = latest(s);
    row.rescue = (row.rescue || 0) + n;
    row.closing = s.cash;
    log(s, title + " · " + money(n) + " 확보" + (months ? " · 다음 달부터 원금 분할 상환" : ""));
    if (s.cash >= 0) advance(s);
    return true;
  }
  function quit(s) {
    if (s.phase !== "play" || s.cash < debt(s)) return false;
    const n = debt(s);
    financing(s, -n);
    s.loans = [];
    finish(s, "자진 철수");
    return true;
  }
  return {
    setup,
    forecast,
    closeMonth,
    quit,
    story,
    choose,
    options,
    action,
    lifelines,
    rescue,
    explain,
    money,
    targets,
    meters,
    labels,
    rounds,
    debt,
    latest,
    service,
  };
})(
  typeof module === "undefined" ? Data : require("./data.js"),
  typeof module === "undefined" ? Stories : require("./stories.js"),
);
if (typeof module !== "undefined") module.exports = Game;

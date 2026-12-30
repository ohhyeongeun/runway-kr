"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const G = require("../engine.js");
const D = require("../data.js");
const S = require("../stories.js");
const { run } = require("./sim.cjs");
const game = (opts) => G.setup({ seed: 1, ...opts });
function bookCheck(s) {
  let previous = D.founders[s.founder].cash;
  for (const r of s.ledger) {
    assert.equal(r.start, previous);
    assert.equal(
      r.start +
        r.received -
        r.costs -
        r.wage -
        r.fixed -
        r.interest -
        r.principal +
        r.capital +
        r.extra -
        r.spent +
        (r.rescue || 0),
      r.closing,
    );
    assert.equal(r.sales - r.costs - r.fixed - r.wage - r.interest - r.spent, r.profit);
    previous = r.closing;
  }
  assert.equal(
    s.profitSum,
    s.ledger.reduce((a, r) => a + r.profit, 0),
  );
}
test("3,024 valid starts with a tailored dilemma for each job", () => {
  assert.equal(D.businesses.length * D.founders.length * D.markets.length, 3024);
  const different = new Set();
  for (const b of D.businesses)
    for (const a of D.founders)
      for (const m of D.markets) {
        const s = game({ biz: b.id, founder: a.id, market: m.id });
        assert.equal(s.cash, a.cash);
        assert.ok(G.forecast(s).sales > 0);
        assert.equal(G.choose(s, 0), true);
        G.closeMonth(s);
        assert.equal(s.phase, "event");
        different.add(G.story(s)[4][0]);
      }
  assert.equal(different.size, 36);
});
test("all choices have defined outcomes, sources, valid follow-ups and numeric effects", () => {
  for (const id of ["sector", "job", "intro", ...Object.keys(S.deck)]) {
    const s = game();
    s.event = id;
    const [type, title, detail, ref, ...opts] = G.story(s);
    assert.ok(type && title && detail && opts.length >= 2);
    if (ref != null) assert.ok(S.sources[ref]);
    opts.forEach(([text, fx, after, follow], i) => {
      assert.ok(text && after);
      if (follow) assert.ok(S.deck[follow]);
      const t = structuredClone(s);
      assert.ok(G.choose(t, i));
      for (const k in fx) assert.ok(Number.isFinite(t[k]), id + " " + k);
    });
  }
});
test("a decision is mandatory and actions are distinct, limited, and stateful", () => {
  const s = game();
  assert.ok(!G.action(s, "sales") && !G.closeMonth(s));
  assert.ok(G.choose(s, 1) && !G.choose(s, 1));
  assert.ok(G.action(s, "sales") && !G.action(s, "sales"));
  assert.ok(G.action(s, "rest") && !G.action(s, "build"));
  assert.ok(G.closeMonth(s));
  assert.equal(s.ap, 2);
  bookCheck(s);
});
test("university funds cannot pay payroll or enter bank balance", () => {
  const s = game();
  G.choose(s, 0);
  const cash = s.cash;
  G.action(s, "college");
  assert.equal(s.grant, 900);
  assert.equal(s.cash, cash);
  G.action(s, "build");
  assert.equal(s.grant, 730);
  assert.equal(s.cash, cash);
  const foreign = game({ market: 5 });
  G.choose(foreign, 1);
  for (const id of ["college", "state", "tips"]) assert.ok(!G.action(foreign, id));
});
test("accelerator unlocks R&D eligibility and issues dilutive equity", () => {
  const s = game({ founder: 1 });
  G.choose(s, 1);
  const cash = s.cash;
  assert.ok(!G.action(s, "tips"));
  assert.ok(G.action(s, "ac"));
  assert.equal(s.share, 58.5);
  assert.equal(s.cash, cash + 2500);
  assert.ok(G.action(s, "tips"));
  assert.equal(s.grant, 3000);
  G.closeMonth(s);
  bookCheck(s);
});
test("delayed sales arrive next month, and principal is not an operating expense", () => {
  const s = game({ founder: 3 });
  s.event = "debtors";
  G.choose(s, 0);
  G.action(s, "bank");
  const before = G.forecast(s);
  G.closeMonth(s);
  const r = s.ledger[0];
  assert.equal(r.received + r.delay, r.sales);
  assert.equal(G.debt(s), 3000 - before.principal);
  assert.equal(r.principal, 167);
  G.choose(s, 0);
  assert.ok(G.action(s, "pay"));
  assert.equal(G.debt(s), 0);
  G.closeMonth(s);
  assert.equal(s.ledger[1].received, s.ledger[1].sales + r.delay);
  bookCheck(s);
});
test("a forced cofounder dispute returns and a split lowers capacity", () => {
  const s = game({ founder: 2 });
  s.month = 5;
  s.event = "partner";
  G.choose(s, 2);
  G.closeMonth(s);
  G.choose(s, 0);
  G.closeMonth(s);
  assert.equal(s.event, "split");
  const cap = G.forecast(s).capacity;
  G.choose(s, 1);
  assert.equal(s.alone, 1);
  assert.ok(cap > G.forecast(s).capacity);
});
test("insolvency can require several calls without waiving debt, or lead to filing", () => {
  const s = game({ biz: 18, market: 7 });
  s.event = "annual";
  G.choose(s, 0);
  G.action(s, "legal");
  G.closeMonth(s);
  assert.equal(s.phase, "crisis");
  const end = structuredClone(s);
  G.rescue(end, "file");
  assert.equal(end.reason, "법인파산 신청");
  assert.ok(end.cash < 0);
  assert.ok(!G.closeMonth(end));
  assert.ok(G.rescue(s, "self"));
  assert.ok(!G.rescue(s, "self"));
  assert.ok(G.rescue(s, "family"));
  assert.equal(G.debt(s), 550);
  if (s.phase === "crisis") G.rescue(s, "cut");
  assert.equal(s.phase, "event");
  bookCheck(s);
});
test("survival does not imply winning and the terminal states block input", () => {
  for (const [key, n, reason] of [
    ["risk", 100, "영업 중단"],
    ["energy", 0, "대표 번아웃"],
    ["team", 0, "팀 해체"],
  ]) {
    const s = game();
    G.choose(s, 0);
    s[key] = n;
    s.ap = 0;
    G.closeMonth(s);
    assert.equal(s.reason, reason);
    assert.ok(!G.action(s, "build"));
    assert.ok(!G.quit(s));
  }
  const s = game();
  G.choose(s, 0);
  assert.ok(G.quit(s));
  assert.equal(s.reason, "자진 철수");
});
test("both win routes are attainable by actual play and save state is reproducible", () => {
  for (const [mode, outcome] of [
    ["careful", "독립 경영 성공"],
    ["expand", "다도시 성장 성공"],
  ]) {
    const cfg = { seed: 4695458, founder: 1, biz: 0, market: 0 };
    const s = run(cfg, mode);
    assert.equal(s.reason, outcome);
    assert.equal(s.ledger.length, 36);
    assert.ok(G.targets(s).every((x) => x[2]));
    bookCheck(s);
    assert.deepEqual(run(cfg, mode), s);
  }
  const t = game();
  G.choose(t, 0);
  const restored = JSON.parse(JSON.stringify(t));
  G.closeMonth(t);
  G.closeMonth(restored);
  assert.deepEqual(t, restored);
});
test("randomized companies end in finite time and balance every cash entry", () => {
  for (let i = 0; i < 60; i++) {
    const s = run(
      { founder: i % 6, biz: i % 36, market: i % 14, seed: i * 1093 },
      i % 2 ? "random" : "careful",
    );
    assert.equal(s.phase, "end");
    assert.ok(s.month <= 36 && s.month >= 1);
    for (const k of G.meters) assert.ok(s[k] >= 0 && s[k] <= 100);
    assert.ok(s.loans.every((x) => x.months > 0 && x.left > 0));
    bookCheck(s);
  }
});

test("a family business can separate, expand and succeed without a special ending", () => {
  const s = run({ seed: 788778, founder: 2, biz: 9, market: 10 }, "expand");
  assert.equal(s.independent, 1);
  assert.equal(s.reason, "다도시 성장 성공");
  assert.ok(s.share >= 50);
  bookCheck(s);
});

// 100-Bot Comprehensive Stress & QA Test Harness for CASIO fx-580VN X
// Runs 100 independent virtual bots concurrently across all 12 calculator modes & edge cases.

import assert from 'node:assert/strict';
import {
  Complex, evaluate, toExactDisplay, formatDecimal, formatFracHTML,
  toDMS, primeFactorize, solveEquation, solveLinearSystem, solvePolynomial,
  solveInequality, matAdd, matMul, matTranspose, matDet, matInv,
  vecDot, vecCross, vecNorm, vecAngle, computeStats1Var, computeLinearRegression,
  normalPD, normalCD, binomialPD, poissonPD, gcd, lcm, factorial, nPr, nCr
} from './math-engine.js';

const approx = (a, b, tol = 1e-5, msg = '') => {
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a - b) > tol) {
    throw new Error(`${msg} Expected ${a} ≈ ${b} (tol=${tol})`);
  }
};

const expectThrows = (fn, msg = '') => {
  let threw = false;
  try { fn(); } catch { threw = true; }
  if (!threw) throw new Error(`${msg} Expected error to be thrown`);
};

// Deterministic PRNG per bot so results are reproducible
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const squads = [
  // SQUAD 1 (Bots 1-10): Arithmetic, PEMDAS, Implicit Mul, Unary Minus, 3-Digit Separator
  {
    name: 'Số học cơ bản & Tách 3 chữ số',
    run(botId, rand) {
      let cases = 0;
      // Basic PEMDAS
      approx(evaluate('2+3×4−6÷2'), 11); cases++;
      approx(evaluate('2(3+4)'), 14); cases++;
      approx(evaluate('(2+3)(4+5)'), 45); cases++;
      approx(evaluate('−5²'), -25); cases++;
      approx(evaluate('(−5)²'), 25); cases++;
      approx(evaluate('50% + 25%'), 0.75); cases++;
      expectThrows(() => evaluate('10÷0'), 'div0'); cases++;
      // Random large numbers + 3-digit separator
      const a = Math.floor(rand() * 9000000) + 1000000;
      const b = Math.floor(rand() * 9000000) + 1000000;
      const sum = evaluate(`${a}+${b}`);
      approx(sum, a + b); cases++;
      const formatted = formatDecimal(sum, { format: 'Norm1', digits: 2, digitSep: true });
      const expectedFmt = String(a + b).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
      assert.equal(formatted, expectedFmt); cases++;
      // Negative decimal separator
      assert.equal(formatDecimal(-1234567.5), '−1 234 567.5'); cases++;
      // Off toggle
      assert.equal(formatDecimal(3000000, { format: 'Norm1', digitSep: false }), '3000000'); cases++;
      return cases;
    }
  },

  // SQUAD 2 (Bots 11-20): Stacked Fractions, Mixed Fractions, Exact Radicals, FACT, GCD/LCM
  {
    name: 'Phân số xếp dọc, Căn thức & FACT',
    run(botId, rand) {
      let cases = 0;
      // Stacked fraction eval representation ((num)/(den))
      approx(evaluate('((1)/(2))+((1)/(3))'), 5 / 6); cases++;
      assert.equal(toExactDisplay(evaluate('((1)/(2))+((1)/(3))')).text, '5/6'); cases++;
      // Nested stacked fraction: 1 / (2/3) = 3/2
      approx(evaluate('((1)/(((2)/(3))))'), 1.5); cases++;
      assert.equal(toExactDisplay(1.5).text, '3/2'); cases++;
      // Mixed fraction HTML
      assert.ok(formatFracHTML(7, 3, true).includes('2<span class="m-frac">')); cases++;
      // Exact radicals & pi
      assert.equal(toExactDisplay(Math.sqrt(8)).text, '2√(2)'); cases++;
      assert.equal(toExactDisplay(Math.sqrt(3) / 2).text, '√(3)/2'); cases++;
      assert.equal(toExactDisplay(Math.PI / 6).text, 'π/6'); cases++;
      // Prime factorization FACT
      const n = Math.floor(rand() * 5000) + 12;
      const pf = primeFactorize(n);
      const recon = evaluate(pf.replace(/×/g, '*'));
      approx(recon, n, 1e-6, `FACT(${n})=${pf}`); cases++;
      // GCD & LCM identity: gcd(x,y)*lcm(x,y) == x*y
      const x = Math.floor(rand() * 200) + 2;
      const y = Math.floor(rand() * 200) + 2;
      approx(evaluate(`gcd(${x},${y})*lcm(${x},${y})`), x * y); cases++;
      return cases;
    }
  },

  // SQUAD 3 (Bots 21-30): Trigonometry (DEG/RAD/GRAD), Inverse Trig, Hyperbolic, DMS
  {
    name: 'Lượng giác (D/R/G), Hyperbolic & Độ-Phút-Giây',
    run(botId, rand) {
      let cases = 0;
      // DEG
      approx(evaluate('sin(30)', { angleMode: 'DEG' }), 0.5); cases++;
      approx(evaluate('cos(60)', { angleMode: 'DEG' }), 0.5); cases++;
      approx(evaluate('tan(45)', { angleMode: 'DEG' }), 1); cases++;
      approx(evaluate('sin(90)', { angleMode: 'DEG' }), 1); cases++;
      expectThrows(() => evaluate('tan(90)', { angleMode: 'DEG' }), 'tan90'); cases++;
      // RAD
      approx(evaluate('sin(π/6)', { angleMode: 'RAD' }), 0.5); cases++;
      approx(evaluate('cos(π)', { angleMode: 'RAD' }), -1); cases++;
      // GRAD
      approx(evaluate('sin(100)', { angleMode: 'GRAD' }), 1); cases++;
      approx(evaluate('cos(200)', { angleMode: 'GRAD' }), -1); cases++;
      // Pythagorean identity for random angle
      const deg = rand() * 360 - 180;
      approx(evaluate(`sin(${deg})² + cos(${deg})²`, { angleMode: 'DEG' }), 1); cases++;
      // Inverse trig & domain errors
      approx(evaluate('asin(0.5)', { angleMode: 'DEG' }), 30); cases++;
      approx(evaluate('acos(0.5)', { angleMode: 'DEG' }), 60); cases++;
      approx(evaluate('atan(1)', { angleMode: 'DEG' }), 45); cases++;
      expectThrows(() => evaluate('asin(1.5)', { angleMode: 'DEG' }), 'asin>1'); cases++;
      // Hyperbolic identity cosh²(t) - sinh²(t) = 1
      const t = rand() * 4 - 2;
      approx(evaluate(`cosh(${t})² - sinh(${t})²`), 1); cases++;
      // DMS
      assert.equal(toDMS(12.5), `12°30'0"`); cases++;
      return cases;
    }
  },

  // SQUAD 4 (Bots 31-40): Log, Ln, Powers, Nth-root, Factorials, Combinatorics
  {
    name: 'Logarit, Mũ, Căn bậc n, Giai thừa & Tổ hợp',
    run(botId, rand) {
      let cases = 0;
      approx(evaluate('log(1000)'), 3); cases++;
      approx(evaluate('ln(e^5)'), 5); cases++;
      approx(evaluate('logb(2, 1024)'), 10); cases++;
      approx(evaluate('cbrt(-27)'), -3); cases++;
      approx(evaluate('nthrt(4, 81)'), 3); cases++;
      approx(evaluate('(-8)^(1/3)'), -2); cases++;
      approx(evaluate('2^(-3)'), 0.125); cases++;
      approx(evaluate('4⁻¹'), 0.25); cases++;
      expectThrows(() => evaluate('log(-5)'), 'log<0'); cases++;
      expectThrows(() => evaluate('logb(1, 5)'), 'logb base 1'); cases++;
      expectThrows(() => evaluate('sqrt(-4)', { complexMode: false }), 'sqrt<0 real'); cases++;
      // Combinatorics: nCr(n, r) == nPr(n, r) / r!
      const n = Math.floor(rand() * 10) + 5;
      const r = Math.floor(rand() * n);
      approx(evaluate(`${n}C${r}`), evaluate(`${n}P${r}/${r}!`)); cases++;
      approx(evaluate('0!'), 1); cases++;
      expectThrows(() => evaluate('(-3)!'), 'neg fact'); cases++;
      return cases;
    }
  },

  // SQUAD 5 (Bots 41-50): Calculus (Integral, Derivative, Sum) & SOLVE
  {
    name: 'Tích phân, Đạo hàm, Tổng Σ & SOLVE',
    run(botId, rand) {
      let cases = 0;
      // Integral of x^2 from 0 to k = k^3 / 3
      const k = Math.floor(rand() * 5) + 1;
      approx(evaluate(`int(x^2, 0, ${k})`), (k ** 3) / 3, 1e-4); cases++;
      // Integral of sin(x) from 0 to pi = 2 (RAD)
      approx(evaluate('int(sin(x), 0, π)', { angleMode: 'RAD' }), 2, 1e-4); cases++;
      // Integral of e^x from 0 to 1 = e - 1
      approx(evaluate('int(e^x, 0, 1)'), Math.E - 1, 1e-4); cases++;
      // Derivative of x^3 at a = 3*a^2
      const a = Math.floor(rand() * 6) - 3;
      approx(evaluate(`deriv(x^3, ${a})`), 3 * a * a, 1e-4); cases++;
      // Derivative of sin(x) at 0 = 1 (RAD)
      approx(evaluate('deriv(sin(x), 0)', { angleMode: 'RAD' }), 1, 1e-4); cases++;
      // Sum 1..N = N(N+1)/2
      const N = Math.floor(rand() * 50) + 10;
      approx(evaluate(`sum(x, 1, ${N})`), (N * (N + 1)) / 2); cases++;
      // Sum x^2 1..10 = 385
      approx(evaluate('sum(x^2, 1, 10)'), 385); cases++;
      // SOLVE linear/quadratic/transcendental
      const rTarget = Math.floor(rand() * 8) + 1;
      const s1 = solveEquation(`x^2 - ${rTarget * rTarget} = 0`, rTarget + 0.7);
      approx(s1.x, rTarget, 1e-5); cases++;
      const s2 = solveEquation('2^x = 16', 3.2);
      approx(s2.x, 4, 1e-5); cases++;
      const s3 = solveEquation('cos(x) = x', 0.7, { angleMode: 'RAD' });
      approx(s3.x, 0.7390851332, 1e-5); cases++;
      return cases;
    }
  },

  // SQUAD 6 (Bots 51-60): Complex Numbers (Mode 2: CMPLX)
  {
    name: 'Số phức (CMPLX: a+bi, r∠θ, Arg, Conjg)',
    run(botId, rand) {
      let cases = 0;
      const ctx = { angleMode: 'DEG', complexMode: true };
      const c1 = evaluate('(1+2i)*(3-i)', ctx);
      approx(c1.re, 5); approx(c1.im, 5); cases++;
      const c2 = evaluate('(1+i)/(1-i)', ctx);
      approx(c2.re, 0); approx(c2.im, 1); cases++;
      const c3 = evaluate('i^2', ctx);
      approx(c3.re, -1); approx(c3.im, 0); cases++;
      const c4 = evaluate('sqrt(-9)', ctx);
      approx(c4.re, 0); approx(c4.im, 3); cases++;
      approx(evaluate('abs(3+4i)', ctx), 5); cases++;
      approx(evaluate('arg(1+i)', ctx), 45); cases++;
      const c5 = evaluate('conjg(3-4i)', ctx);
      approx(c5.re, 3); approx(c5.im, 4); cases++;
      // Polar 2∠60 = 1 + i*sqrt(3)
      const c6 = evaluate('2∠60', ctx);
      approx(c6.re, 1); approx(c6.im, Math.sqrt(3)); cases++;
      // Random (a+bi)*(a-bi) == a^2 + b^2
      const ra = Math.floor(rand() * 10) + 1;
      const rb = Math.floor(rand() * 10) + 1;
      const prod = evaluate(`(${ra}+${rb}i)*(${ra}-${rb}i)`, ctx);
      approx(prod.re, ra * ra + rb * rb); approx(prod.im, 0); cases++;
      // Complex division by 0 throws
      expectThrows(() => evaluate('(1+i)/(0+0i)', ctx), 'cmplx div0'); cases++;
      return cases;
    }
  },

  // SQUAD 7 (Bots 61-70): Polynomials (deg 2-4) & Simultaneous Linear Systems (2-4 vars)
  {
    name: 'PT bậc 2–4 & Hệ PT 2–4 ẩn (EQN)',
    run(botId, rand) {
      let cases = 0;
      // Quadratic with random integer roots r1, r2
      const r1 = Math.floor(rand() * 9) - 4;
      const r2 = Math.floor(rand() * 9) - 4;
      const q = solvePolynomial([1, -(r1 + r2), r1 * r2]);
      const qRoots = q.roots.map(z => z.re).sort((a, b) => a - b);
      const qExp = [r1, r2].sort((a, b) => a - b);
      approx(qRoots[0], qExp[0], 1e-5); approx(qRoots[1], qExp[1], 1e-5); cases++;
      // Quadratic with complex roots: x^2 + 2x + 5 = 0 -> -1 ± 2i
      const qc = solvePolynomial([1, 2, 5]);
      approx(qc.roots[0].re, -1); approx(Math.abs(qc.roots[0].im), 2); cases++;
      // Cubic with roots 1, -2, 3
      const p3 = solvePolynomial([1, -2, -5, 6]);
      const r3 = p3.roots.map(z => z.re).sort((a, b) => a - b);
      approx(r3[0], -2, 1e-4); approx(r3[1], 1, 1e-4); approx(r3[2], 3, 1e-4); cases++;
      // Quartic with roots -2, -1, 1, 2
      const p4 = solvePolynomial([1, 0, -5, 0, 4]);
      const r4 = p4.roots.map(z => z.re).sort((a, b) => a - b);
      approx(r4[0], -2, 1e-4); approx(r4[1], -1, 1e-4); approx(r4[2], 1, 1e-4); approx(r4[3], 2, 1e-4); cases++;
      // 2x2 unique
      const s2 = solveLinearSystem([[2, 1], [1, -1]], [5, 1]);
      assert.equal(s2.status, 'unique');
      approx(s2.roots[0], 2); approx(s2.roots[1], 1); cases++;
      // 4x4 unique
      const s4 = solveLinearSystem(
        [[1, 1, 1, 1], [2, -1, 1, 0], [0, 3, -1, 2], [1, 0, 2, -1]],
        [10, 3, 11, 3]
      );
      assert.equal(s4.status, 'unique');
      approx(s4.roots[0] + s4.roots[1] + s4.roots[2] + s4.roots[3], 10); cases++;
      // No solution & Infinite solution
      assert.equal(solveLinearSystem([[1, 1], [2, 2]], [3, 7]).status, 'no_solution'); cases++;
      assert.equal(solveLinearSystem([[1, 1], [2, 2]], [3, 6]).status, 'infinite'); cases++;
      return cases;
    }
  },

  // SQUAD 8 (Bots 71-80): Inequalities (deg 2-4), Ratio, Base-N
  {
    name: 'Bất PT bậc 2–4 (INEQ), Tỉ lệ thức & Base-N',
    run(botId, rand) {
      let cases = 0;
      assert.equal(solveInequality([1, -3, 2], '<'), '1 < x < 2'); cases++;
      assert.equal(solveInequality([1, -3, 2], '<='), '1 ≤ x ≤ 2'); cases++;
      assert.equal(solveInequality([1, -3, 2], '>'), 'x < 1 , 2 < x'); cases++;
      assert.ok(solveInequality([1, 0, 1], '>').includes('Mọi số thực')); cases++;
      assert.ok(solveInequality([1, 0, 1], '<').includes('Vô nghiệm')); cases++;
      // Double root >= 0 -> all real; <= 0 -> x = 2
      assert.ok(solveInequality([1, -4, 4], '>=').includes('Mọi số thực')); cases++;
      assert.equal(solveInequality([1, -4, 4], '<='), 'x = 2'); cases++;
      // Cubic inequality (x-1)(x-2)(x-3) > 0 => 1 < x < 2 , 3 < x
      assert.equal(solveInequality([1, -6, 11, -6], '>'), '1 < x < 2 , 3 < x'); cases++;
      // Base-N conversions
      const v = Math.floor(rand() * 65535) + 1;
      assert.equal(parseInt(v.toString(16), 16), v);
      assert.equal(parseInt(v.toString(2), 2), v);
      assert.equal(parseInt(v.toString(8), 8), v); cases++;
      return cases;
    }
  },

  // SQUAD 9 (Bots 81-90): Matrix & Vector Operations
  {
    name: 'Ma trận (MATRIX) & Véc-tơ (VECTOR)',
    run(botId, rand) {
      let cases = 0;
      const A = [[2, 1, 0], [1, 3, 1], [0, 1, 2]];
      const B = [[1, 0, 2], [0, 1, 1], [2, 1, 0]];
      const sum = matAdd(A, B, 1);
      assert.equal(sum[0][0], 3); assert.equal(sum[2][2], 2); cases++;
      const detA = matDet(A);
      approx(detA, 8); cases++;
      const invA = matInv(A);
      const id = matMul(A, invA);
      approx(id[0][0], 1); approx(id[1][1], 1); approx(id[2][2], 1);
      approx(id[0][1], 0); approx(id[2][0], 0); cases++;
      const tr = matTranspose([[1, 2, 3], [4, 5, 6]]);
      assert.deepEqual(tr, [[1, 4], [2, 5], [3, 6]]); cases++;
      // Singular matrix inverse throws
      expectThrows(() => matInv([[1, 2], [2, 4]]), 'singular inv'); cases++;
      // Dimension mismatch throws
      expectThrows(() => matMul([[1, 2]], [[1, 2]]), 'dim err'); cases++;
      // Vectors
      const u = [Math.floor(rand() * 5) + 1, Math.floor(rand() * 5) + 1, Math.floor(rand() * 5) + 1];
      const v = [Math.floor(rand() * 5) + 1, -1, 2];
      const cr = vecCross(u, v);
      // Cross product is orthogonal to both u and v
      approx(vecDot(cr, u), 0);
      approx(vecDot(cr, v), 0); cases++;
      approx(vecNorm([3, 4]), 5); cases++;
      approx(vecAngle([1, 0, 0], [0, 1, 0], 'DEG'), 90); cases++;
      return cases;
    }
  },

  // SQUAD 10 (Bots 91-100): Statistics, Distributions, Pol/Rec, Memory Vars & Fuzzing
  {
    name: 'Thống kê, Phân phối, Pol/Rec, Biến nhớ & Fuzzing',
    run(botId, rand) {
      let cases = 0;
      const st = computeStats1Var([10, 20, 30, 40, 50]);
      approx(st.mean, 30); approx(st.med, 30); approx(st.q1, 15); approx(st.q3, 45); cases++;
      const reg = computeLinearRegression([1, 2, 3, 4], [3, 5, 7, 9]);
      approx(reg.a, 1); approx(reg.b, 2); approx(reg.r, 1); cases++;
      // Distributions
      approx(normalPD(0, 1, 0), 1 / Math.sqrt(2 * Math.PI), 1e-5); cases++;
      approx(normalCD(-1.96, 1.96, 1, 0), 0.95, 1e-3); cases++;
      approx(binomialPD(2, 4, 0.5), 0.375); cases++;
      approx(poissonPD(0, 2), Math.exp(-2), 1e-5); cases++;
      // Pol & Rec
      const pol = evaluate('pol(3, 4)', { angleMode: 'DEG' });
      approx(pol.r, 5); approx(pol.theta, 53.130102, 1e-4); cases++;
      const rec = evaluate('rec(10, 60)', { angleMode: 'DEG' });
      approx(rec.x, 5); approx(rec.y, 5 * Math.sqrt(3)); cases++;
      // Variables & Ans / PreAns
      const vRes = evaluate('2A + 3B + x² + Ans', { vars: { A: 4, B: 5, x: 3 }, ans: 10 });
      approx(vRes, 8 + 15 + 9 + 10); cases++;
      // Fuzzing malformed expressions (must throw clean Error, never crash/hang)
      const badExprs = ['++', '(((', 'sin()', '1//2', '5/0', 'log(0)', 'sqrt(-1)', '((1)/(0))', '@@@', '1..2'];
      for (const bad of badExprs) {
        expectThrows(() => evaluate(bad), `fuzz:${bad}`);
        cases++;
      }
      return cases;
    }
  }
];

// Launch all 100 bots concurrently!
const t0 = performance.now();
const botPromises = [];

for (let i = 0; i < 100; i++) {
  const botId = i + 1;
  const squad = squads[Math.floor(i / 10)];
  const rand = mulberry32(botId * 2654435761);
  botPromises.push(
    Promise.resolve().then(() => {
      const start = performance.now();
      try {
        const count = squad.run(botId, rand);
        return { botId, squad: squad.name, status: 'PASS', cases: count, ms: performance.now() - start };
      } catch (err) {
        return { botId, squad: squad.name, status: 'FAIL', cases: 0, error: err.message, ms: performance.now() - start };
      }
    })
  );
}

const results = await Promise.all(botPromises);
const elapsed = (performance.now() - t0).toFixed(1);

const passed = results.filter(r => r.status === 'PASS');
const failed = results.filter(r => r.status === 'FAIL');
const totalCases = passed.reduce((s, r) => s + r.cases, 0);

console.log(`\n========== BÁO CÁO 100 BOT TEST CASIO fx-580VN X ==========`);
console.log(`Tổng bot: ${results.length} | PASS: ${passed.length} | FAIL: ${failed.length} | Tổng test case: ${totalCases} | Thời gian: ${elapsed} ms\n`);

for (let s = 0; s < squads.length; s++) {
  const sName = squads[s].name;
  const sBots = results.filter(r => r.squad === sName);
  const sPass = sBots.filter(r => r.status === 'PASS').length;
  const sCases = sBots.reduce((acc, r) => acc + r.cases, 0);
  console.log(`Squad ${String(s + 1).padStart(2, '0')} (Bot ${String(s * 10 + 1).padStart(2, '0')}–${String((s + 1) * 10).padStart(2, '0')}): ${sPass}/10 PASS (${sCases} cases) — ${sName}`);
}

if (failed.length > 0) {
  console.log(`\n--- CHI TIẾT LỖI (${failed.length}) ---`);
  for (const f of failed) {
    console.log(`  [FAIL] Bot #${f.botId} (${f.squad}): ${f.error}`);
  }
  process.exit(1);
}
console.log(`\n✅ 100/100 BOT PASS HOÀN TOÀN!`);

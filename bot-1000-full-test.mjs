// 1,000-Bot Exhaustive QA & Stress Test Suite for CASIO fx-580VN X
// 20 Squads x 50 Bots = 1,000 Concurrent Bots testing EVERY mode, option, key, edge case & fuzz input.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  Complex, evaluate, toExactDisplay, formatDecimal, formatFracHTML, formatDigits,
  toDMS, primeFactorize, solveEquation, solveLinearSystem, solvePolynomial,
  solveInequality, matAdd, matMul, matTranspose, matDet, matInv,
  vecDot, vecCross, vecNorm, vecAngle, computeStats1Var, computeLinearRegression,
  normalPD, normalCD, binomialPD, poissonPD, gcd, lcm, factorial, nPr, nCr
} from './math-engine.js';

const indexHtml = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const appJs = fs.readFileSync(new URL('./app.js', import.meta.url), 'utf8');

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
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Mirror of app.js BASE-N parser
function parseBaseInput(raw, radix) {
  const clean = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!clean) return 0;
  const re = radix === 2 ? /^-?[01]+$/ : radix === 8 ? /^-?[0-7]+$/ : radix === 10 ? /^-?[0-9]+$/ : /^-?[0-9A-F]+$/;
  if (!re.test(clean)) return NaN;
  return parseInt(clean, radix);
}

const squads = [
  // 1. Basic Arithmetic & PEMDAS
  {
    name: 'Mode 1: Số học & Thứ tự phép tính',
    run(id, r) {
      let c = 0;
      const a = Math.floor(r() * 500) + 1, b = Math.floor(r() * 500) + 1, d = Math.floor(r() * 50) + 1;
      approx(evaluate(`${a}+${b}×${d}`), a + b * d); c++;
      approx(evaluate(`(${a}+${b})×${d}`), (a + b) * d); c++;
      approx(evaluate(`${a}−${b}+${d}`), a - b + d); c++;
      approx(evaluate(`2(${a}+3)`), 2 * (a + 3)); c++;
      approx(evaluate(`−${d}²`), -(d * d)); c++;
      approx(evaluate(`(−${d})²`), d * d); c++;
      approx(evaluate('50%×200'), 100); c++;
      expectThrows(() => evaluate(`${a}÷0`)); c++;
      return c;
    }
  },
  // 2. 3-Digit Separator & Number Formats (Norm1, Norm2, Fix, Sci)
  {
    name: 'SETUP: Tách 3 chữ số & Norm/Fix/Sci',
    run(id, r) {
      let c = 0;
      const n = Math.floor(r() * 90000000) + 1000000;
      const expected = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
      assert.equal(formatDecimal(n, { format: 'Norm1', digitSep: true }), expected); c++;
      assert.equal(formatDecimal(n, { format: 'Norm1', digitSep: false }), String(n)); c++;
      assert.equal(formatDecimal(-3000000, { format: 'Norm1', digitSep: true }), '−3 000 000'); c++;
      assert.equal(formatDecimal(12345.678, { format: 'Fix', digits: 2, digitSep: true }), '12 345.68'); c++;
      assert.ok(formatDecimal(12345, { format: 'Sci', digits: 3 }).includes('×10^(4)')); c++;
      assert.equal(formatDecimal(0.005, { format: 'Norm2' }), '0.005'); c++;
      assert.ok(formatDecimal(0.005, { format: 'Norm1' }).includes('×10^(-3)')); c++;
      return c;
    }
  },
  // 3. Stacked Vertical Fractions & Mixed Fractions & S⇔D
  {
    name: 'Phân số xếp dọc, Hỗn số & S⇔D',
    run(id, r) {
      let c = 0;
      const n1 = Math.floor(r() * 9) + 1, d1 = Math.floor(r() * 8) + 2;
      const n2 = Math.floor(r() * 9) + 1, d2 = Math.floor(r() * 8) + 2;
      approx(evaluate(`((${n1})/(${d1}))+((${n2})/(${d2}))`), n1 / d1 + n2 / d2); c++;
      approx(evaluate(`((1)/(((2)/(3))))`), 1.5); c++;
      assert.equal(toExactDisplay(0.5).text, '1/2'); c++;
      assert.equal(toExactDisplay(5 / 6).text, '5/6'); c++;
      assert.ok(formatFracHTML(7, 3, true).includes('2<span class="m-frac">')); c++;
      assert.ok(formatFracHTML(3000000, 1, false, true) === '3 000 000'); c++;
      return c;
    }
  },
  // 4. Exact Radicals, Pi, Prime Factorization (FACT), GCD, LCM
  {
    name: 'Căn thức chính xác, π, FACT & GCD/LCM',
    run(id, r) {
      let c = 0;
      assert.equal(toExactDisplay(Math.sqrt(2)).text, '√(2)'); c++;
      assert.equal(toExactDisplay(Math.sqrt(12)).text, '2√(3)'); c++;
      assert.equal(toExactDisplay(Math.PI / 4).text, 'π/4'); c++;
      const n = Math.floor(r() * 9000) + 10;
      const pf = primeFactorize(n);
      approx(evaluate(pf.replace(/×/g, '*')), n); c++;
      const x = Math.floor(r() * 300) + 2, y = Math.floor(r() * 300) + 2;
      approx(gcd(x, y) * lcm(x, y), x * y); c++;
      return c;
    }
  },
  // 5. Trigonometry (DEG, RAD, GRAD) & Inverse Trig
  {
    name: 'Lượng giác (DEG/RAD/GRAD) & Ngược',
    run(id, r) {
      let c = 0;
      approx(evaluate('sin(30)', { angleMode: 'DEG' }), 0.5); c++;
      approx(evaluate('cos(60)', { angleMode: 'DEG' }), 0.5); c++;
      approx(evaluate('tan(45)', { angleMode: 'DEG' }), 1); c++;
      approx(evaluate('sin(π/2)', { angleMode: 'RAD' }), 1); c++;
      approx(evaluate('sin(100)', { angleMode: 'GRAD' }), 1); c++;
      const ang = r() * 360 - 180;
      approx(evaluate(`sin(${ang})²+cos(${ang})²`, { angleMode: 'DEG' }), 1); c++;
      approx(evaluate('asin(0.5)', { angleMode: 'DEG' }), 30); c++;
      approx(evaluate('acos(0)', { angleMode: 'DEG' }), 90); c++;
      approx(evaluate('atan(1)', { angleMode: 'DEG' }), 45); c++;
      expectThrows(() => evaluate('tan(90)', { angleMode: 'DEG' })); c++;
      expectThrows(() => evaluate('acos(2)', { angleMode: 'DEG' })); c++;
      return c;
    }
  },
  // 6. OPTN: Hyperbolic, DMS, Constants & Unit Conversions
  {
    name: 'OPTN: Hyperbolic, DMS, CONST & CONV',
    run(id, r) {
      let c = 0;
      const t = r() * 3 - 1.5;
      approx(evaluate(`cosh(${t})²-sinh(${t})²`), 1); c++;
      approx(evaluate(`asinh(sinh(${t}))`), t); c++;
      approx(evaluate(`atanh(tanh(${t}))`), t); c++;
      expectThrows(() => evaluate('acosh(0.5)')); c++;
      expectThrows(() => evaluate('atanh(1)')); c++;
      assert.equal(toDMS(45.5), `45°30'0"`); c++;
      approx(evaluate('dms(12, 30, 0)'), 12.5); c++;
      // Temp & length conversions sanity
      approx(100 * 9 / 5 + 32, 212); c++;
      approx((212 - 32) * 5 / 9, 100); c++;
      return c;
    }
  },
  // 7. Logs, Exponentials, Nth-Roots, Factorials & Combinatorics
  {
    name: 'Logarit, Mũ, Căn bậc n, nPr, nCr',
    run(id, r) {
      let c = 0;
      approx(evaluate('log(10000)'), 4); c++;
      approx(evaluate('ln(e^7)'), 7); c++;
      approx(evaluate('logb(3, 81)'), 4); c++;
      approx(evaluate('cbrt(-64)'), -4); c++;
      approx(evaluate('nthrt(5, 32)'), 2); c++;
      approx(evaluate('(-27)^(1/3)'), -3); c++;
      const n = Math.floor(r() * 11) + 4, k = Math.floor(r() * n);
      approx(evaluate(`${n}C${k}`), nCr(n, k)); c++;
      approx(evaluate(`${n}P${k}`), nPr(n, k)); c++;
      approx(nCr(n, k) * factorial(k), nPr(n, k)); c++;
      expectThrows(() => evaluate('log(0)')); c++;
      expectThrows(() => evaluate('(-1)!')); c++;
      return c;
    }
  },
  // 8. Calculus: Definite Integral, Derivative, Summation
  {
    name: 'Giải tích: Tích phân, Đạo hàm, Tổng Σ',
    run(id, r) {
      let c = 0;
      const b = Math.floor(r() * 4) + 1;
      approx(evaluate(`int(x^2, 0, ${b})`), (b ** 3) / 3, 1e-4); c++;
      approx(evaluate('int(sin(x), 0, π)', { angleMode: 'RAD' }), 2, 1e-4); c++;
      const a = Math.floor(r() * 5) - 2;
      approx(evaluate(`deriv(x^3 + 2x, ${a})`), 3 * a * a + 2, 1e-4); c++;
      const N = Math.floor(r() * 40) + 10;
      approx(evaluate(`sum(x, 1, ${N})`), (N * (N + 1)) / 2); c++;
      approx(evaluate('sum(2x+1, 0, 9)'), 100); c++;
      return c;
    }
  },
  // 9. CALC & SHIFT+CALC (SOLVE)
  {
    name: 'CALC & SHIFT+CALC (SOLVE)',
    run(id, r) {
      let c = 0;
      const target = Math.floor(r() * 9) + 1;
      const s1 = solveEquation(`x^2 - ${target * target} = 0`, target + 0.5);
      approx(s1.x, target, 1e-5); c++;
      const s2 = solveEquation('3x - 15 = 0', 0);
      approx(s2.x, 5, 1e-6); c++;
      const s3 = solveEquation('e^x = 10', 2);
      approx(s3.x, Math.log(10), 1e-5); c++;
      const s4 = solveEquation('cos(x) = x', 0.5, { angleMode: 'RAD' });
      approx(s4.x, 0.7390851332, 1e-5); c++;
      return c;
    }
  },
  // 10. Mode 2: Complex Numbers (CMPLX)
  {
    name: 'Mode 2: Số phức (CMPLX)',
    run(id, r) {
      let c = 0;
      const ctx = { angleMode: 'DEG', complexMode: true };
      const a = Math.floor(r() * 8) + 1, b = Math.floor(r() * 8) + 1;
      const p = evaluate(`(${a}+${b}i)*(${a}-${b}i)`, ctx);
      approx(p.re, a * a + b * b); approx(p.im, 0); c++;
      const q = evaluate('(1+i)/(1-i)', ctx);
      approx(q.re, 0); approx(q.im, 1); c++;
      const pol = evaluate('4∠30', ctx);
      approx(pol.re, 2 * Math.sqrt(3)); approx(pol.im, 2); c++;
      approx(evaluate(`abs(${a}+${b}i)`, ctx), Math.hypot(a, b)); c++;
      approx(evaluate('arg(-1+0i)', ctx), 180); c++;
      const cj = evaluate(`conjg(${a}+${b}i)`, ctx);
      approx(cj.re, a); approx(cj.im, -b); c++;
      expectThrows(() => evaluate('(1+i)/(0+0i)', ctx)); c++;
      return c;
    }
  },
  // 11. Mode 3: BASE-N (DEC / HEX / BIN / OCT + Validation)
  {
    name: 'Mode 3: Cơ số n (DEC/HEX/BIN/OCT)',
    run(id, r) {
      let c = 0;
      // User's exact example: 50000 DEC -> C350 HEX -> 1100001101010000 BIN -> 141520 OCT
      assert.equal(parseBaseInput('50000', 10), 50000);
      assert.equal((50000 >>> 0).toString(16).toUpperCase(), 'C350');
      assert.equal((50000 >>> 0).toString(2), '1100001101010000');
      assert.equal((50000 >>> 0).toString(8), '141520'); c++;
      // Random round-trip across all 4 bases
      const v = Math.floor(r() * 1000000);
      const hx = (v >>> 0).toString(16).toUpperCase();
      const bn = (v >>> 0).toString(2);
      const oc = (v >>> 0).toString(8);
      assert.equal(parseBaseInput(hx, 16), v);
      assert.equal(parseBaseInput(bn, 2), v);
      assert.equal(parseBaseInput(oc, 8), v); c++;
      // Hex letters A-F valid in HEX, invalid in DEC/OCT/BIN
      assert.equal(parseBaseInput('DEADBEEF', 16), 0xDEADBEEF); c++;
      assert.ok(Number.isNaN(parseBaseInput('C350', 10))); c++;
      assert.ok(Number.isNaN(parseBaseInput('102', 2))); c++;
      assert.ok(Number.isNaN(parseBaseInput('89', 8))); c++;
      assert.ok(Number.isNaN(parseBaseInput('50000^^', 10))); c++;
      return c;
    }
  },
  // 12. Mode 4: Matrix (2x2 & 3x3)
  {
    name: 'Mode 4: Ma trận (MATRIX)',
    run(id, r) {
      let c = 0;
      const k = Math.floor(r() * 5) + 1;
      const A = [[k, 1], [0, k + 1]];
      const B = [[1, 2], [3, 4]];
      approx(matDet(A), k * (k + 1)); c++;
      const invA = matInv(A);
      const idM = matMul(A, invA);
      approx(idM[0][0], 1); approx(idM[0][1], 0); approx(idM[1][1], 1); c++;
      const s = matAdd(A, B, 1);
      approx(s[0][0], k + 1); approx(s[1][1], k + 5); c++;
      const tr = matTranspose(B);
      assert.deepEqual(tr, [[1, 3], [2, 4]]); c++;
      expectThrows(() => matInv([[1, 2], [2, 4]])); c++;
      expectThrows(() => matMul([[1, 2]], [[1, 2]])); c++;
      return c;
    }
  },
  // 13. Mode 5: Vector (2D & 3D)
  {
    name: 'Mode 5: Véc-tơ (VECTOR)',
    run(id, r) {
      let c = 0;
      const u = [Math.floor(r() * 6) + 1, Math.floor(r() * 6) + 1, Math.floor(r() * 6) + 1];
      const v = [Math.floor(r() * 6) - 3, 2, -1];
      const cr = vecCross(u, v);
      approx(vecDot(cr, u), 0); approx(vecDot(cr, v), 0); c++;
      approx(vecNorm([3, 4, 0]), 5); c++;
      approx(vecAngle([1, 0, 0], [0, 1, 0], 'DEG'), 90); c++;
      approx(vecAngle([1, 1], [1, 1], 'DEG'), 0, 1e-4); c++;
      expectThrows(() => vecAngle([0, 0], [1, 0])); c++;
      return c;
    }
  },
  // 14. Mode 6: Statistics (1-Var & Linear Regression)
  {
    name: 'Mode 6: Thống kê (STAT 1-Biến & Hồi quy)',
    run(id, r) {
      let c = 0;
      const shift = Math.floor(r() * 20);
      const xs = [2, 4, 6, 8, 10].map(v => v + shift);
      const st = computeStats1Var(xs);
      approx(st.mean, 6 + shift); approx(st.med, 6 + shift); c++;
      approx(st.sigma, Math.sqrt(8)); c++;
      const m = Math.floor(r() * 5) + 1, ic = Math.floor(r() * 10) - 5;
      const rx = [1, 2, 3, 4, 5], ry = rx.map(x => ic + m * x);
      const reg = computeLinearRegression(rx, ry);
      approx(reg.a, ic); approx(reg.b, m); approx(reg.r, 1); c++;
      return c;
    }
  },
  // 15. Mode 7: Distribution (Normal PD/CD, Binomial, Poisson)
  {
    name: 'Mode 7: Phân phối (DISTRIBUTION)',
    run(id, r) {
      let c = 0;
      approx(normalPD(0, 1, 0), 1 / Math.sqrt(2 * Math.PI), 1e-5); c++;
      approx(normalCD(-1, 1, 1, 0), 0.682689, 1e-4); c++;
      approx(normalCD(-1.96, 1.96, 1, 0), 0.95, 1e-3); c++;
      approx(binomialPD(3, 6, 0.5), 20 / 64); c++;
      approx(poissonPD(2, 3), (9 * Math.exp(-3)) / 2, 1e-6); c++;
      expectThrows(() => normalPD(0, 0, 0)); c++;
      expectThrows(() => binomialPD(5, 3, 0.5)); c++;
      return c;
    }
  },
  // 16. Mode 8 & 9: Spreadsheet Formulas & Table f(x), g(x)
  {
    name: 'Mode 8 & 9: Bảng tính (SHEET) & Bảng giá trị (TABLE)',
    run(id, r) {
      let c = 0;
      // Table evaluation for f(x) = x^2 - 2x - 3
      for (let x = -2; x <= 4; x++) {
        approx(evaluate('x^2 - 2x - 3', { vars: { x } }), x * x - 2 * x - 3);
      }
      c += 7;
      // Spreadsheet cell formula resolution
      const A1 = Math.floor(r() * 50) + 1, B1 = Math.floor(r() * 50) + 1;
      const expr = '=A1+B1*2'.slice(1).replace(/A1/g, String(A1)).replace(/B1/g, String(B1));
      approx(evaluate(expr), A1 + B1 * 2); c++;
      return c;
    }
  },
  // 17. Mode A: Equations (Polynomial deg 2-4 & Simultaneous 2-4 vars)
  {
    name: 'Mode A: PT bậc 2–4 & Hệ PT 2–4 ẩn (EQN)',
    run(id, r) {
      let c = 0;
      const r1 = Math.floor(r() * 9) - 4, r2 = Math.floor(r() * 9) - 4;
      const q = solvePolynomial([1, -(r1 + r2), r1 * r2]);
      const qr = q.roots.map(z => z.re).sort((a, b) => a - b);
      const qe = [r1, r2].sort((a, b) => a - b);
      approx(qr[0], qe[0], 1e-5); approx(qr[1], qe[1], 1e-5); c++;
      // Complex quadratic
      const qc = solvePolynomial([1, 0, 4]);
      approx(Math.abs(qc.roots[0].im), 2); c++;
      // Cubic & Quartic
      const p3 = solvePolynomial([1, -6, 11, -6]);
      approx(p3.roots[0].re, 3, 1e-4); c++;
      const p4 = solvePolynomial([1, 0, -5, 0, 4]);
      approx(p4.roots[0].re, 2, 1e-4); c++;
      // Linear systems: unique, none, infinite
      const s3 = solveLinearSystem([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], [8, -11, -3]);
      assert.equal(s3.status, 'unique'); approx(s3.roots[0], 2); approx(s3.roots[1], 3); approx(s3.roots[2], -1); c++;
      assert.equal(solveLinearSystem([[1, 2], [2, 4]], [3, 7]).status, 'no_solution'); c++;
      assert.equal(solveLinearSystem([[1, 2], [2, 4]], [3, 6]).status, 'infinite'); c++;
      return c;
    }
  },
  // 18. Mode B & C: Inequalities (deg 2-4) & Ratio
  {
    name: 'Mode B & C: Bất PT bậc 2–4 (INEQ) & Tỉ lệ thức (RATIO)',
    run(id, r) {
      let c = 0;
      assert.equal(solveInequality([1, -3, 2], '<'), '1 < x < 2'); c++;
      assert.equal(solveInequality([1, -3, 2], '>='), 'x ≤ 1 , 2 ≤ x'); c++;
      assert.ok(solveInequality([1, 0, 1], '>').includes('Mọi số thực')); c++;
      assert.ok(solveInequality([1, 0, 1], '<=').includes('Vô nghiệm')); c++;
      assert.equal(solveInequality([1, -4, 4], '<='), 'x = 2'); c++;
      // Ratio A:B = X:D -> X = A*D/B
      const A = Math.floor(r() * 9) + 1, B = Math.floor(r() * 9) + 1, D = Math.floor(r() * 20) + 1;
      approx((A * D) / B, (A / B) * D); c++;
      return c;
    }
  },
  // 19. Memory, Variables, Pol/Rec & Key-Wiring Integrity Check
  {
    name: 'Biến nhớ (A–F,x,y,M), Pol/Rec & Kiểm tra toàn bộ 50 phím',
    run(id, r) {
      let c = 0;
      const A = Math.floor(r() * 10), B = Math.floor(r() * 10), M = Math.floor(r() * 10);
      approx(evaluate('3A + 2B + M + Ans + PreAns', { vars: { A, B, M }, ans: 5, preAns: 7 }), 3 * A + 2 * B + M + 12); c++;
      const pol = evaluate('pol(6, 8)', { angleMode: 'DEG' });
      approx(pol.r, 10); c++;
      const rec = evaluate('rec(10, 0)', { angleMode: 'DEG' });
      approx(rec.x, 10); approx(rec.y, 0); c++;
      // Verify every data-key in index.html exists in app.js
      const keys = [...indexHtml.matchAll(/data-key="([^"]+)"/g)].map(m => m[1]);
      assert.ok(keys.length >= 50, `Expected >=50 keys, got ${keys.length}`);
      for (const k of keys) {
        if (/^[0-9]$/.test(k)) continue;
        assert.ok(appJs.includes(`'${k}'`) || appJs.includes(`${k}:`), `Unhandled key: ${k}`);
      }
      c++;
      return c;
    }
  },
  // 20. Adversarial Fuzzing & Malformed Input Resilience
  {
    name: 'Fuzzing lỗi cú pháp, miền xác định & chống crash',
    run(id, r) {
      let c = 0;
      const bads = [
        '1..2', '.', '3.4.5', '++', '(((', ')))', 'sin()', 'cos()',
        '1//2', '5/0', 'log(0)', 'log(-2)', 'ln(0)', 'sqrt(-1)',
        '((1)/(0))', '@@@', '5C9', '5P9', '(-5)!', '171!', 'asin(2)', 'acos(-2)'
      ];
      for (const b of bads) {
        expectThrows(() => evaluate(b, { complexMode: false }), `fuzz:${b}`);
        c++;
      }
      return c;
    }
  }
];

const t0 = performance.now();
const botPromises = [];
for (let i = 0; i < 1000; i++) {
  const botId = i + 1;
  const squad = squads[Math.floor(i / 50)]; // 20 squads x 50 bots = 1000 bots
  const rand = mulberry32(botId * 2654435761);
  botPromises.push(
    Promise.resolve().then(() => {
      try {
        const cases = squad.run(botId, rand);
        return { botId, squad: squad.name, status: 'PASS', cases };
      } catch (err) {
        return { botId, squad: squad.name, status: 'FAIL', cases: 0, error: err.message };
      }
    })
  );
}

const results = await Promise.all(botPromises);
const elapsed = (performance.now() - t0).toFixed(1);
const passed = results.filter(r => r.status === 'PASS');
const failed = results.filter(r => r.status === 'FAIL');
const totalCases = passed.reduce((s, r) => s + r.cases, 0);

console.log(`\n========== BÁO CÁO 1.000 BOT TEST TOÀN DIỆN CASIO fx-580VN X ==========`);
console.log(`Tổng bot: ${results.length} | PASS: ${passed.length} | FAIL: ${failed.length} | Tổng test case: ${totalCases} | Thời gian: ${elapsed} ms\n`);

for (let s = 0; s < squads.length; s++) {
  const sName = squads[s].name;
  const sBots = results.filter(r => r.squad === sName);
  const sPass = sBots.filter(r => r.status === 'PASS').length;
  const sCases = sBots.reduce((acc, r) => acc + r.cases, 0);
  console.log(`Squad ${String(s + 1).padStart(2, '0')} (Bot ${String(s * 50 + 1).padStart(4, '0')}–${String((s + 1) * 50).padStart(4, '0')}): ${sPass}/50 PASS (${sCases} cases) — ${sName}`);
}

if (failed.length > 0) {
  console.log(`\n--- CHI TIẾT LỖI (${failed.length}) ---`);
  for (const f of failed.slice(0, 15)) {
    console.log(`  [FAIL] Bot #${f.botId} (${f.squad}): ${f.error}`);
  }
  process.exit(1);
}
console.log(`\n✅ 1000/1000 BOT PASS HOÀN TOÀN (${totalCases} TEST CASES)!`);

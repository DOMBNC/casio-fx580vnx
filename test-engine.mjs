import assert from 'node:assert/strict';
import {
  Complex, evaluate, toExactDisplay, formatDecimal, primeFactorize, solveEquation,
  solveLinearSystem, solvePolynomial, solveInequality,
  matAdd, matMul, matDet, matInv, vecDot, vecCross, vecAngle,
  computeStats1Var, computeLinearRegression, normalCD, binomialPD
} from './math-engine.js';

const approx = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, `Expected ${a} ≈ ${b}`);

// 1. Basic & Implicit Multiplication
approx(evaluate('2+3*4'), 14);
approx(evaluate('2(3+4)'), 14);
approx(evaluate('2π', { angleMode: 'RAD' }), 2 * Math.PI);
approx(evaluate('sin(30)+cos(60)', { angleMode: 'DEG' }), 1);
approx(evaluate('sin(π/6)', { angleMode: 'RAD' }), 0.5);
approx(evaluate('logb(2,8)'), 3);
approx(evaluate('5!'), 120);
approx(evaluate('5C2'), 10);
approx(evaluate('5P2'), 20);
approx(evaluate('gcd(24,36)'), 12);
approx(evaluate('lcm(12,18)'), 36);

// 2. Exact Display (fraction, pi, radical)
assert.equal(toExactDisplay(0.75).text, '3/4');
assert.equal(toExactDisplay(Math.sqrt(3) / 2).text, '√(3)/2');
assert.equal(toExactDisplay(Math.PI / 3).text, 'π/3');
assert.equal(primeFactorize(360), '2^3×3^2×5');
assert.equal(formatDecimal(3000000), '3 000 000');
assert.equal(formatDecimal(1234567.89), '1 234 567.89');
assert.equal(formatDecimal(-9876543), '−9 876 543');
assert.equal(toExactDisplay(3000000).html, '3 000 000');

// 3. Calculus: integral, derivative, sum
approx(evaluate('int(x^2, 0, 3)'), 9, 1e-5);
approx(evaluate('deriv(x^3, 2)'), 12, 1e-5);
approx(evaluate('sum(x, 1, 100)'), 5050);

// 4. SOLVE (SHIFT+CALC)
const sol = solveEquation('x^2 - 5x + 6 = 0', 4);
approx(sol.x, 3, 1e-6);

// 5. Complex Mode
const cRes = evaluate('(1+2i)*(3-i)', { complexMode: true });
assert.ok(cRes instanceof Complex);
approx(cRes.re, 5);
approx(cRes.im, 5);

// 6. Simultaneous Linear System (3x3)
const lin = solveLinearSystem([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], [8, -11, -3]);
assert.equal(lin.status, 'unique');
approx(lin.roots[0], 2);
approx(lin.roots[1], 3);
approx(lin.roots[2], -1);

// 7. Polynomials (deg 2, 3, 4)
const p2 = solvePolynomial([1, -3, 2]);
approx(p2.roots[0].re, 2);
approx(p2.roots[1].re, 1);
approx(p2.extremum.x, 1.5);
approx(p2.extremum.y, -0.25);

const p3 = solvePolynomial([1, -6, 11, -6]); // roots 3, 2, 1
approx(p3.roots[0].re, 3, 1e-5);
approx(p3.roots[1].re, 2, 1e-5);
approx(p3.roots[2].re, 1, 1e-5);

const p4 = solvePolynomial([1, 0, -5, 0, 4]); // roots 2, 1, -1, -2
approx(p4.roots[0].re, 2, 1e-5);
approx(p4.roots[3].re, -2, 1e-5);

// 8. Inequality
const ineq = solveInequality([1, -3, 2], '<');
assert.equal(ineq, '1 < x < 2');

// 9. Matrix & Vector
const A = [[1, 2], [3, 4]], B = [[5, 6], [7, 8]];
approx(matDet(A), -2);
const invA = matInv(A);
const prod = matMul(A, invA);
approx(prod[0][0], 1);
approx(prod[0][1], 0);
approx(vecDot([1, 2, 3], [4, 5, 6]), 32);
assert.deepEqual(vecCross([1, 0, 0], [0, 1, 0]), [0, 0, 1]);
approx(vecAngle([1, 0], [0, 1], 'DEG'), 90);

// 10. Statistics & Distribution
const st = computeStats1Var([2, 4, 6, 8, 10]);
approx(st.mean, 6);
approx(st.med, 6);
const reg = computeLinearRegression([1, 2, 3], [2, 4, 6]);
approx(reg.b, 2);
approx(reg.r, 1);
approx(normalCD(-1, 1, 1, 0), 0.682689, 1e-4);
approx(binomialPD(2, 4, 0.5), 0.375);

console.log('ALL 10 MATH ENGINE TEST SUITES PASSED!');

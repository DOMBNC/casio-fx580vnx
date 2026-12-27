// CASIO fx-580VN X Math Engine & Solvers
// Supports: Exact fractions/radicals, DEG/RAD/GRAD, Complex, Base-N, Matrix, Vector,
// Statistics, Distribution, Table, Polynomial (deg 2-4), Simultaneous (2-4 vars),
// Inequalities (deg 2-4), Ratio, Calculus (integral, derivative, sum), SOLVE, Prime Factorization.

export const EPS = 1e-11;

export function gcd(a, b) {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b !== 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
}

export function lcm(a, b) {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  if (a === 0 || b === 0) return 0;
  return Math.round((a / gcd(a, b)) * b);
}

export function factorial(n) {
  if (!Number.isFinite(n) || n < 0 || Math.abs(n - Math.round(n)) > 1e-9) {
    throw new Error('Math ERROR');
  }
  n = Math.round(n);
  if (n > 170) throw new Error('Math ERROR');
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

export function nPr(n, r) {
  if (n < 0 || r < 0 || r > n || !Number.isInteger(n) || !Number.isInteger(r)) {
    throw new Error('Math ERROR');
  }
  let res = 1;
  for (let i = 0; i < r; i++) res *= (n - i);
  return res;
}

export function nCr(n, r) {
  if (n < 0 || r < 0 || r > n || !Number.isInteger(n) || !Number.isInteger(r)) {
    throw new Error('Math ERROR');
  }
  r = Math.min(r, n - r);
  let res = 1;
  for (let i = 1; i <= r; i++) {
    res = (res * (n - r + i)) / i;
  }
  return Math.round(res);
}

export function primeFactorize(n) {
  if (!Number.isFinite(n) || Math.abs(n - Math.round(n)) > 1e-9) {
    throw new Error('Math ERROR');
  }
  let num = Math.round(n);
  if (Math.abs(num) < 2) return String(num);
  const sign = num < 0 ? '-' : '';
  num = Math.abs(num);
  if (num > 1e12) return String(n);
  const factors = [];
  let d = 2;
  while (d * d <= num) {
    let count = 0;
    while (num % d === 0) {
      num = Math.floor(num / d);
      count++;
    }
    if (count > 0) factors.push(count > 1 ? `${d}^${count}` : `${d}`);
    d = d === 2 ? 3 : d + 2;
  }
  if (num > 1) factors.push(`${num}`);
  return sign + factors.join('×');
}

// Convert decimal to continued fraction rational approximation
export function toFraction(x, maxDen = 10000) {
  if (!Number.isFinite(x)) return null;
  if (Math.abs(x) < 1e-12) return { num: 0, den: 1 };
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  if (Math.abs(ax - Math.round(ax)) < 1e-10) {
    return { num: sign * Math.round(ax), den: 1 };
  }
  let h1 = 1, h2 = 0, k1 = 0, k2 = 1;
  let b = ax;
  for (let iter = 0; iter < 30; iter++) {
    const a = Math.floor(b);
    let aux = h1; h1 = a * h1 + h2; h2 = aux;
    aux = k1; k1 = a * k1 + k2; k2 = aux;
    if (k1 > maxDen) {
      h1 = h2; k1 = k2;
      break;
    }
    if (Math.abs(ax - h1 / k1) < 1e-10) break;
    const rem = b - a;
    if (rem < 1e-12) break;
    b = 1 / rem;
  }
  if (k1 <= maxDen && Math.abs(ax - h1 / k1) < 1e-9) {
    const g = gcd(h1, k1);
    return { num: sign * (h1 / g), den: k1 / g };
  }
  return null;
}

export function formatDigits(str, digitSep = true) {
  if (!digitSep) return str;
  const s = String(str);
  const sign = s.startsWith('-') || s.startsWith('−') ? s[0] : '';
  const body = sign ? s.slice(1) : s;
  const dotIdx = body.indexOf('.');
  const intPart = dotIdx === -1 ? body : body.slice(0, dotIdx);
  const fracPart = dotIdx === -1 ? '' : body.slice(dotIdx);
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return sign + grouped + fracPart;
}

// Try to represent a real number in exact Casio form (fraction, k*pi/d, k*sqrt(n)/d)
export function toExactDisplay(val, digitSep = true) {
  if (!Number.isFinite(val)) return null;
  if (Math.abs(val) < 1e-12) return { type: 'int', text: '0', html: '0' };

  // 1. Integer or simple fraction
  const frac = toFraction(val, 10000);
  if (frac) {
    if (frac.den === 1) {
      const disp = formatDigits(String(frac.num).replace('-', '−'), digitSep);
      return { type: 'int', text: String(frac.num), html: disp };
    }
    return {
      type: 'frac',
      num: frac.num,
      den: frac.den,
      text: `${frac.num}/${frac.den}`,
      html: formatFracHTML(frac.num, frac.den, false, digitSep)
    };
  }

  // 2. Multiple of pi
  const piFrac = toFraction(val / Math.PI, 360);
  if (piFrac && piFrac.num !== 0) {
    const sign = piFrac.num < 0 ? '−' : '';
    const n = Math.abs(piFrac.num);
    const numStr = n === 1 ? 'π' : `${n}π`;
    if (piFrac.den === 1) {
      return { type: 'pi', text: `${sign}${numStr}`, html: `${sign}${numStr}` };
    }
    return {
      type: 'pi',
      text: `${sign}${numStr}/${piFrac.den}`,
      html: `${sign}<span class="m-frac"><span class="m-num">${numStr}</span><span class="m-den">${piFrac.den}</span></span>`
    };
  }

  // 3. Radical k * sqrt(r) / d
  const rads = [2, 3, 5, 6, 7, 10, 11, 13, 14, 15, 17, 19, 21, 22, 23, 26, 29, 30];
  for (const r of rads) {
    const sr = Math.sqrt(r);
    const rf = toFraction(val / sr, 100);
    if (rf && rf.num !== 0) {
      const sign = rf.num < 0 ? '−' : '';
      const n = Math.abs(rf.num);
      const radHtml = `<span class="m-sqrt">√<span class="m-rad">${r}</span></span>`;
      const numHtml = n === 1 ? radHtml : `${n}${radHtml}`;
      const numTxt = n === 1 ? `√(${r})` : `${n}√(${r})`;
      if (rf.den === 1) {
        return { type: 'rad', text: `${sign}${numTxt}`, html: `${sign}${numHtml}` };
      }
      return {
        type: 'rad',
        text: `${sign}${numTxt}/${rf.den}`,
        html: `${sign}<span class="m-frac"><span class="m-num">${numHtml}</span><span class="m-den">${rf.den}</span></span>`
      };
    }
  }
  return null;
}

export function formatFracHTML(num, den, mixed = false, digitSep = true) {
  const sign = num < 0 ? '−' : '';
  const an = Math.abs(num);
  if (den === 1) return `${sign}${formatDigits(an, digitSep)}`;
  if (mixed && an > den) {
    const whole = Math.floor(an / den);
    const rem = an % den;
    return `${sign}${formatDigits(whole, digitSep)}<span class="m-frac"><span class="m-num">${formatDigits(rem, digitSep)}</span><span class="m-den">${formatDigits(den, digitSep)}</span></span>`;
  }
  return `${sign}<span class="m-frac"><span class="m-num">${formatDigits(an, digitSep)}</span><span class="m-den">${formatDigits(den, digitSep)}</span></span>`;
}

export function formatDecimal(val, settings = { format: 'Norm1', digits: 2, digitSep: true }) {
  if (!Number.isFinite(val)) {
    if (Number.isNaN(val)) return 'Math ERROR';
    return val > 0 ? '∞' : '−∞';
  }
  if (Math.abs(val) < 1e-13) return '0';
  const { format = 'Norm1', digits = 2, digitSep = true } = settings;

  if (format === 'Fix') {
    return formatDigits(val.toFixed(digits).replace('-', '−'), digitSep);
  }
  if (format === 'Sci') {
    const s = val.toExponential(Math.max(0, digits - 1));
    return formatSciString(s);
  }
  // Norm1 (default Casio): use sci if |x| < 10^-2 or |x| >= 10^10
  // Norm2: use sci if |x| < 10^-9 or |x| >= 10^10
  const lowThresh = format === 'Norm2' ? 1e-9 : 1e-2;
  const absV = Math.abs(val);
  if (absV >= 1e10 || (absV > 0 && absV < lowThresh)) {
    const s = Number(val.toPrecision(10)).toExponential();
    return formatSciString(s);
  }
  // Clean floating point noise (10 significant digits)
  let str = Number(val.toPrecision(10)).toString();
  if (str.includes('e')) return formatSciString(str);
  return formatDigits(str.replace('-', '−'), digitSep);
}

function formatSciString(s) {
  const [mant, exp] = s.split('e');
  const cleanMant = parseFloat(mant).toString().replace('-', '−');
  const cleanExp = parseInt(exp, 10);
  return `${cleanMant}×10^(${cleanExp})`;
}

export function formatSciHTML(str) {
  return str.replace(/×10\^\((-?\d+)\)/g, '×10<sup>$1</sup>');
}

export function toDMS(val) {
  const sign = val < 0 ? '−' : '';
  const absV = Math.abs(val);
  const d = Math.floor(absV + 1e-12);
  const remM = (absV - d) * 60;
  const m = Math.floor(remM + 1e-10);
  const s = Math.round(((remM - m) * 60) * 100) / 100;
  return `${sign}${d}°${m}'${s}"`;
}

// ==================== COMPLEX NUMBERS ====================
export class Complex {
  constructor(re = 0, im = 0) {
    this.re = Math.abs(re) < 1e-13 ? 0 : re;
    this.im = Math.abs(im) < 1e-13 ? 0 : im;
  }
  static from(x) {
    return x instanceof Complex ? x : new Complex(x, 0);
  }
  add(b) { b = Complex.from(b); return new Complex(this.re + b.re, this.im + b.im); }
  sub(b) { b = Complex.from(b); return new Complex(this.re - b.re, this.im - b.im); }
  mul(b) {
    b = Complex.from(b);
    return new Complex(this.re * b.re - this.im * b.im, this.re * b.im + this.im * b.re);
  }
  div(b) {
    b = Complex.from(b);
    const d = b.re * b.re + b.im * b.im;
    if (d < 1e-30) throw new Error('Math ERROR');
    return new Complex((this.re * b.re + this.im * b.im) / d, (this.im * b.re - this.re * b.im) / d);
  }
  abs() { return Math.hypot(this.re, this.im); }
  arg(angleMode = 'DEG') {
    const r = Math.atan2(this.im, this.re);
    if (angleMode === 'DEG') return r * 180 / Math.PI;
    if (angleMode === 'GRAD') return r * 200 / Math.PI;
    return r;
  }
  conj() { return new Complex(this.re, -this.im); }
  pow(b) {
    b = Complex.from(b);
    if (this.re === 0 && this.im === 0) {
      if (b.re === 0 && b.im === 0) throw new Error('Math ERROR');
      return new Complex(0, 0);
    }
    const r = this.abs();
    const theta = Math.atan2(this.im, this.re);
    const lnr = Math.log(r);
    // exp((lnr + i*theta)*(b.re + i*b.im))
    const rePart = lnr * b.re - theta * b.im;
    const imPart = lnr * b.im + theta * b.re;
    const mag = Math.exp(rePart);
    return new Complex(mag * Math.cos(imPart), mag * Math.sin(imPart));
  }
  sqrt() { return this.pow(new Complex(0.5, 0)); }
  format(settings, polar = false, angleMode = 'DEG') {
    if (polar) {
      const r = formatDecimal(this.abs(), settings);
      const ang = formatDecimal(this.arg(angleMode), settings);
      return `${r}∠${ang}`;
    }
    if (Math.abs(this.im) < 1e-11) return formatDecimal(this.re, settings);
    if (Math.abs(this.re) < 1e-11) {
      if (Math.abs(this.im - 1) < 1e-11) return 'i';
      if (Math.abs(this.im + 1) < 1e-11) return '−i';
      return `${formatDecimal(this.im, settings)}i`;
    }
    const reStr = formatDecimal(this.re, settings);
    const imAbs = Math.abs(this.im);
    const sign = this.im >= 0 ? '+' : '−';
    const imStr = Math.abs(imAbs - 1) < 1e-11 ? 'i' : `${formatDecimal(imAbs, settings)}i`;
    return `${reStr}${sign}${imStr}`;
  }
}

// ==================== EXPRESSION PARSER & EVALUATOR ====================
// Supports real & complex evaluation, trig in DEG/RAD/GRAD, calculus functions

function toRad(x, mode) {
  if (mode === 'DEG') return x * Math.PI / 180;
  if (mode === 'GRAD') return x * Math.PI / 200;
  return x;
}
function fromRad(x, mode) {
  if (mode === 'DEG') return x * 180 / Math.PI;
  if (mode === 'GRAD') return x * 200 / Math.PI;
  return x;
}

const TOKEN_TYPES = {
  NUM: 'NUM',
  ID: 'ID',
  OP: 'OP',
  LPAREN: 'LPAREN',
  RPAREN: 'RPAREN',
  COMMA: 'COMMA',
  POSTFIX: 'POSTFIX'
};

const FUNCTIONS = new Set([
  'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
  'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
  'log', 'ln', 'logb', 'sqrt', 'cbrt', 'nthrt', 'abs',
  'exp', 'tenpow', 'int', 'sum', 'deriv',
  'gcd', 'lcm', 'rnd', 'ranint', 'pol', 'rec',
  'arg', 'conjg', 're', 'im', 'dms'
]);

export function tokenize(expr) {
  const tokens = [];
  let i = 0;
  const s = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/∛/g, 'cbrt')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁻¹/g, '^(-1)')
    .replace(/∠/g, '@'); // polar operator

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }

    // Number (including decimal — reject multiple dots like 1..2 or lone '.')
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dots = 0;
      while (i < s.length && /[0-9.]/.test(s[i])) {
        if (s[i] === '.') dots++;
        numStr += s[i++];
      }
      if (dots > 1 || numStr === '.') throw new Error('Syntax ERROR');
      // Scientific E notation
      if (i < s.length && (s[i] === 'E')) {
        numStr += 'e'; i++;
        if (i < s.length && (s[i] === '+' || s[i] === '-')) numStr += s[i++];
        while (i < s.length && /[0-9]/.test(s[i])) numStr += s[i++];
      }
      const val = parseFloat(numStr);
      if (Number.isNaN(val)) throw new Error('Syntax ERROR');
      tokens.push({ type: TOKEN_TYPES.NUM, value: val });
      continue;
    }

    // Identifiers & functions (letters only so 5C2 -> 5, C, 2 and 5P2 -> 5, P, 2)
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z_]/.test(s[i])) {
        id += s[i++];
      }
      const low = id.toLowerCase();
      if (FUNCTIONS.has(low) || low === 'pi' || low === 'ans' || low === 'preans' || low === 'ran') {
        tokens.push({ type: TOKEN_TYPES.ID, value: low });
      } else if (id === 'P' || id === 'C') {
        tokens.push({ type: TOKEN_TYPES.OP, value: id });
      } else if (id.length > 1 && /^[ABCDEFxyMe]+$/i.test(id)) {
        // Implicit multiplication of single-letter variables e.g. 2xy -> 2*x*y
        for (const c of id) {
          tokens.push({ type: TOKEN_TYPES.ID, value: c });
        }
      } else {
        tokens.push({ type: TOKEN_TYPES.ID, value: id });
      }
      continue;
    }

    if (ch === '(') { tokens.push({ type: TOKEN_TYPES.LPAREN, value: '(' }); i++; continue; }
    if (ch === ')') { tokens.push({ type: TOKEN_TYPES.RPAREN, value: ')' }); i++; continue; }
    if (ch === ',') { tokens.push({ type: TOKEN_TYPES.COMMA, value: ',' }); i++; continue; }
    if (ch === '!' || ch === '%') { tokens.push({ type: TOKEN_TYPES.POSTFIX, value: ch }); i++; continue; }
    if (ch === '°') { tokens.push({ type: TOKEN_TYPES.POSTFIX, value: '°' }); i++; continue; }
    if ('+-*/^@'.includes(ch)) {
      tokens.push({ type: TOKEN_TYPES.OP, value: ch });
      i++;
      continue;
    }
    throw new Error('Syntax ERROR');
  }

  // Insert implicit multiplication tokens where appropriate
  const out = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const cur = tokens[idx];
    if (idx > 0) {
      const prev = tokens[idx - 1];
      const prevIsVal =
        prev.type === TOKEN_TYPES.NUM ||
        prev.type === TOKEN_TYPES.RPAREN ||
        prev.type === TOKEN_TYPES.POSTFIX ||
        (prev.type === TOKEN_TYPES.ID && !FUNCTIONS.has(prev.value));
      const curStartsVal =
        cur.type === TOKEN_TYPES.NUM ||
        cur.type === TOKEN_TYPES.LPAREN ||
        cur.type === TOKEN_TYPES.ID;
      if (prevIsVal && curStartsVal) {
        out.push({ type: TOKEN_TYPES.OP, value: '*' });
      }
    }
    out.push(cur);
  }
  return out;
}

export function evaluate(expr, ctx = {}) {
  const {
    angleMode = 'DEG',
    complexMode = false,
    vars = {},
    ans = 0,
    preAns = 0
  } = ctx;

  const tokens = tokenize(expr);
  if (tokens.length === 0) return 0;
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpr() {
    let left = parseTerm();
    while (peek() && peek().type === TOKEN_TYPES.OP && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseTerm();
      left = applyAddSub(left, right, op);
    }
    return left;
  }

  function parseTerm() {
    let left = parseUnary();
    while (peek() && peek().type === TOKEN_TYPES.OP && (peek().value === '*' || peek().value === '/')) {
      const op = consume().value;
      const right = parseUnary();
      left = applyMulDiv(left, right, op);
    }
    return left;
  }

  function parseUnary() {
    if (peek() && peek().type === TOKEN_TYPES.OP && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const val = parseUnary();
      if (op === '-') {
        return val instanceof Complex ? new Complex(-val.re, -val.im) : -val;
      }
      return val;
    }
    return parsePower();
  }

  function parsePower() {
    let base = parsePolar();
    if (peek() && peek().type === TOKEN_TYPES.OP && peek().value === '^') {
      consume();
      const exp = parseUnary();
      base = applyPow(base, exp);
    }
    return base;
  }

  function parsePolar() {
    let left = parseCombinatorics();
    while (peek() && peek().type === TOKEN_TYPES.OP && peek().value === '@') {
      consume();
      const angle = parseCombinatorics();
      const r = asReal(left);
      const rad = toRad(asReal(angle), angleMode);
      left = new Complex(r * Math.cos(rad), r * Math.sin(rad));
    }
    return left;
  }

  function parseCombinatorics() {
    let left = parsePostfix();
    while (peek() && peek().type === TOKEN_TYPES.OP && (peek().value === 'P' || peek().value === 'C')) {
      const op = consume().value;
      const right = parsePostfix();
      left = op === 'P' ? nPr(asReal(left), asReal(right)) : nCr(asReal(left), asReal(right));
    }
    return left;
  }

  function parsePostfix() {
    let val = parsePrimary();
    while (peek() && peek().type === TOKEN_TYPES.POSTFIX) {
      const op = consume().value;
      if (op === '!') val = factorial(asReal(val));
      else if (op === '%') val = applyMulDiv(val, 100, '/');
      else if (op === '°') val = asReal(val);
    }
    return val;
  }

  function parsePrimary() {
    const t = peek();
    if (!t) throw new Error('Syntax ERROR');

    if (t.type === TOKEN_TYPES.NUM) {
      consume();
      return t.value;
    }

    if (t.type === TOKEN_TYPES.LPAREN) {
      consume();
      const val = parseExpr();
      if (peek() && peek().type === TOKEN_TYPES.RPAREN) consume();
      return val;
    }

    if (t.type === TOKEN_TYPES.ID) {
      const name = consume().value;
      if (FUNCTIONS.has(name)) {
        // Special calculus functions: int(expr, a, b), deriv(expr, a), sum(expr, a, b)
        if (name === 'int' || name === 'deriv' || name === 'sum') {
          return parseCalculusFunc(name);
        }
        // Standard function call: either f(args) or f unary
        const args = [];
        if (peek() && peek().type === TOKEN_TYPES.LPAREN) {
          consume();
          if (peek() && peek().type !== TOKEN_TYPES.RPAREN) {
            args.push(parseExpr());
            while (peek() && peek().type === TOKEN_TYPES.COMMA) {
              consume();
              args.push(parseExpr());
            }
          }
          if (peek() && peek().type === TOKEN_TYPES.RPAREN) consume();
        } else {
          args.push(parseUnary());
        }
        return callFunction(name, args);
      }

      // Constants & Variables
      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      if (name === 'i') {
        if (!complexMode) throw new Error('Math ERROR');
        return new Complex(0, 1);
      }
      if (name === 'ans') return ans;
      if (name === 'preans') return preAns;
      if (name === 'ran') return Math.random();
      if (name in vars) return vars[name];
      const upper = name.toUpperCase();
      if (upper in vars) return vars[upper];
      const lower = name.toLowerCase();
      if (lower in vars) return vars[lower];
      return 0;
    }

    throw new Error('Syntax ERROR');
  }

  function parseCalculusFunc(name) {
    if (!peek() || peek().type !== TOKEN_TYPES.LPAREN) throw new Error('Syntax ERROR');
    consume(); // '('
    // Capture raw tokens for arg0 (expression in x), then evaluate numeric bounds
    const exprTokens = [];
    let depth = 0;
    while (peek()) {
      const tk = peek();
      if (tk.type === TOKEN_TYPES.LPAREN) depth++;
      else if (tk.type === TOKEN_TYPES.RPAREN) {
        if (depth === 0) break;
        depth--;
      } else if (tk.type === TOKEN_TYPES.COMMA && depth === 0) {
        break;
      }
      exprTokens.push(consume());
    }
    const subExpr = tokensToString(exprTokens);
    const numArgs = [];
    while (peek() && peek().type === TOKEN_TYPES.COMMA) {
      consume();
      numArgs.push(asReal(parseExpr()));
    }
    if (peek() && peek().type === TOKEN_TYPES.RPAREN) consume();

    const evalAtX = (xVal) => {
      const res = evaluate(subExpr, { ...ctx, vars: { ...vars, x: xVal, X: xVal } });
      return asReal(res);
    };

    if (name === 'int') {
      if (numArgs.length < 2) throw new Error('Syntax ERROR');
      return numericalIntegrate(evalAtX, numArgs[0], numArgs[1]);
    }
    if (name === 'deriv') {
      if (numArgs.length < 1) throw new Error('Syntax ERROR');
      return numericalDerivative(evalAtX, numArgs[0]);
    }
    if (name === 'sum') {
      if (numArgs.length < 2) throw new Error('Syntax ERROR');
      const a = Math.round(numArgs[0]);
      const b = Math.round(numArgs[1]);
      if (b - a > 100000) throw new Error('Math ERROR');
      let total = 0;
      for (let k = a; k <= b; k++) total += evalAtX(k);
      return total;
    }
    throw new Error('Syntax ERROR');
  }

  function tokensToString(tks) {
    return tks.map(t => String(t.value)).join(' ');
  }

  function asReal(v) {
    if (v instanceof Complex) {
      if (Math.abs(v.im) > 1e-10) throw new Error('Math ERROR');
      return v.re;
    }
    if (!Number.isFinite(v)) throw new Error('Math ERROR');
    return v;
  }

  function applyAddSub(a, b, op) {
    if (a instanceof Complex || b instanceof Complex) {
      const ca = Complex.from(a), cb = Complex.from(b);
      return op === '+' ? ca.add(cb) : ca.sub(cb);
    }
    return op === '+' ? a + b : a - b;
  }

  function applyMulDiv(a, b, op) {
    if (a instanceof Complex || b instanceof Complex) {
      const ca = Complex.from(a), cb = Complex.from(b);
      return op === '*' ? ca.mul(cb) : ca.div(cb);
    }
    if (op === '/') {
      if (Math.abs(b) < 1e-300) throw new Error('Math ERROR');
      return a / b;
    }
    return a * b;
  }

  function applyPow(a, b) {
    if (a instanceof Complex || b instanceof Complex) {
      return Complex.from(a).pow(Complex.from(b));
    }
    if (a < 0 && !Number.isInteger(b)) {
      if (complexMode) return new Complex(a, 0).pow(new Complex(b, 0));
      // Allow odd roots of negative numbers e.g. (-8)^(1/3)
      const f = toFraction(b, 100);
      if (f && f.den % 2 === 1) {
        return Math.pow(-a, b) * (f.num % 2 === 0 ? 1 : -1);
      }
      throw new Error('Math ERROR');
    }
    const r = Math.pow(a, b);
    if (!Number.isFinite(r)) throw new Error('Math ERROR');
    return r;
  }

  function callFunction(name, args) {
    const a0 = args[0];
    switch (name) {
      case 'sin': {
        const r = Math.sin(toRad(asReal(a0), angleMode));
        return Math.abs(r) < 1e-14 ? 0 : r;
      }
      case 'cos': {
        const r = Math.cos(toRad(asReal(a0), angleMode));
        return Math.abs(r) < 1e-14 ? 0 : r;
      }
      case 'tan': {
        const rad = toRad(asReal(a0), angleMode);
        if (Math.abs(Math.cos(rad)) < 1e-13) throw new Error('Math ERROR');
        const r = Math.tan(rad);
        return Math.abs(r) < 1e-14 ? 0 : r;
      }
      case 'asin': {
        const x = asReal(a0);
        if (x < -1 || x > 1) throw new Error('Math ERROR');
        return fromRad(Math.asin(x), angleMode);
      }
      case 'acos': {
        const x = asReal(a0);
        if (x < -1 || x > 1) throw new Error('Math ERROR');
        return fromRad(Math.acos(x), angleMode);
      }
      case 'atan': return fromRad(Math.atan(asReal(a0)), angleMode);
      case 'sinh': return Math.sinh(asReal(a0));
      case 'cosh': return Math.cosh(asReal(a0));
      case 'tanh': return Math.tanh(asReal(a0));
      case 'asinh': return Math.asinh(asReal(a0));
      case 'acosh': {
        const x = asReal(a0);
        if (x < 1) throw new Error('Math ERROR');
        return Math.acosh(x);
      }
      case 'atanh': {
        const x = asReal(a0);
        if (Math.abs(x) >= 1) throw new Error('Math ERROR');
        return Math.atanh(x);
      }
      case 'log': {
        const x = asReal(a0);
        if (x <= 0) throw new Error('Math ERROR');
        return Math.log10(x);
      }
      case 'ln': {
        const x = asReal(a0);
        if (x <= 0) throw new Error('Math ERROR');
        return Math.log(x);
      }
      case 'logb': {
        if (args.length < 2) throw new Error('Syntax ERROR');
        const base = asReal(args[0]), x = asReal(args[1]);
        if (base <= 0 || base === 1 || x <= 0) throw new Error('Math ERROR');
        return Math.log(x) / Math.log(base);
      }
      case 'sqrt': {
        if (a0 instanceof Complex) return a0.sqrt();
        if (a0 < 0) {
          if (complexMode) return new Complex(0, Math.sqrt(-a0));
          throw new Error('Math ERROR');
        }
        return Math.sqrt(a0);
      }
      case 'cbrt': return Math.cbrt(asReal(a0));
      case 'nthrt': {
        if (args.length < 2) throw new Error('Syntax ERROR');
        const n = asReal(args[0]), x = asReal(args[1]);
        if (n === 0) throw new Error('Math ERROR');
        if (x < 0 && Math.abs(n % 2) === 1) return -Math.pow(-x, 1 / n);
        if (x < 0) throw new Error('Math ERROR');
        return Math.pow(x, 1 / n);
      }
      case 'abs': return a0 instanceof Complex ? a0.abs() : Math.abs(asReal(a0));
      case 'exp': return Math.exp(asReal(a0));
      case 'tenpow': return Math.pow(10, asReal(a0));
      case 'gcd': return gcd(asReal(args[0]), asReal(args[1]));
      case 'lcm': return lcm(asReal(args[0]), asReal(args[1]));
      case 'rnd': return Math.round(asReal(a0) * 1e10) / 1e10;
      case 'ranint': {
        const lo = Math.ceil(asReal(args[0]));
        const hi = Math.floor(asReal(args[1]));
        if (lo > hi) throw new Error('Math ERROR');
        return Math.floor(Math.random() * (hi - lo + 1)) + lo;
      }
      case 'arg': return Complex.from(a0).arg(angleMode);
      case 'conjg': return Complex.from(a0).conj();
      case 're': return Complex.from(a0).re;
      case 'im': return Complex.from(a0).im;
      case 'pol': {
        const x = asReal(args[0]), y = asReal(args[1]);
        const r = Math.hypot(x, y);
        const theta = fromRad(Math.atan2(y, x), angleMode);
        return { _pair: true, r, theta, label: `r=${formatDecimal(r)}, θ=${formatDecimal(theta)}` };
      }
      case 'rec': {
        const r = asReal(args[0]), theta = toRad(asReal(args[1]), angleMode);
        const x = r * Math.cos(theta);
        const y = r * Math.sin(theta);
        return { _pair: true, x, y, label: `X=${formatDecimal(x)}, Y=${formatDecimal(y)}` };
      }
      case 'dms': {
        const d = asReal(args[0] || 0);
        const m = asReal(args[1] || 0);
        const s = asReal(args[2] || 0);
        const sign = d < 0 ? -1 : 1;
        return sign * (Math.abs(d) + Math.abs(m) / 60 + Math.abs(s) / 3600);
      }
      default:
        throw new Error('Syntax ERROR');
    }
  }

  const result = parseExpr();
  if (pos < tokens.length) throw new Error('Syntax ERROR');
  return result;
}

// ==================== CALCULUS & SOLVE ====================
export function numericalIntegrate(f, a, b) {
  if (a === b) return 0;
  const sign = b < a ? -1 : 1;
  if (b < a) [a, b] = [b, a];
  // Composite Simpson's rule with 200 subintervals
  const n = 200;
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  for (let i = 1; i < n; i++) {
    sum += (i % 2 === 0 ? 2 : 4) * f(a + i * h);
  }
  const res = sign * (h / 3) * sum;
  if (!Number.isFinite(res)) throw new Error('Math ERROR');
  return Math.abs(res) < 1e-12 ? 0 : res;
}

export function numericalDerivative(f, x) {
  const h = 1e-5 * Math.max(1, Math.abs(x));
  // 5-point stencil
  const d = (-f(x + 2 * h) + 8 * f(x + h) - 8 * f(x - h) + f(x - 2 * h)) / (12 * h);
  if (!Number.isFinite(d)) throw new Error('Math ERROR');
  return Math.abs(d) < 1e-11 ? 0 : d;
}

// SHIFT+CALC (SOLVE) using damped Newton-Raphson
export function solveEquation(expr, initialX = 0, ctx = {}) {
  const parts = expr.split('=');
  const targetExpr = parts.length === 2 ? `(${parts[0]})-(${parts[1]})` : expr;
  const f = (x) => {
    const v = evaluate(targetExpr, { ...ctx, vars: { ...ctx.vars, x, X: x } });
    if (v instanceof Complex) throw new Error('Math ERROR');
    return v;
  };

  let x = initialX;
  for (let iter = 0; iter < 100; iter++) {
    const fx = f(x);
    if (Math.abs(fx) < 1e-11) return { x, residual: fx };
    const dfx = numericalDerivative(f, x);
    if (Math.abs(dfx) < 1e-13) {
      x += 0.137;
      continue;
    }
    const step = fx / dfx;
    x -= step;
    if (Math.abs(step) < 1e-12 && Math.abs(f(x)) < 1e-9) {
      return { x, residual: f(x) };
    }
  }
  const res = f(x);
  if (Math.abs(res) < 1e-6) return { x, residual: res };
  throw new Error("Can't Solve");
}

// ==================== EQUATION SOLVERS (MODE A) ====================

// Simultaneous Linear System Ax = b (2, 3, or 4 unknowns)
export function solveLinearSystem(A, b) {
  const n = A.length;
  const M = A.map((row, i) => [...row.map(Number), Number(b[i])]);

  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > Math.abs(M[pivot][col])) pivot = row;
    }
    if (Math.abs(M[pivot][col]) < 1e-12) continue;
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const div = M[col][col];
    for (let j = col; j <= n; j++) M[col][j] /= div;
    for (let row = 0; row < n; row++) {
      if (row !== col) {
        const factor = M[row][col];
        for (let j = col; j <= n; j++) M[row][j] -= factor * M[col][j];
      }
    }
  }

  // Check rank / consistency
  let rank = 0;
  for (let i = 0; i < n; i++) {
    const allZero = M[i].slice(0, n).every(v => Math.abs(v) < 1e-10);
    if (allZero) {
      if (Math.abs(M[i][n]) > 1e-10) return { status: 'no_solution' };
    } else {
      rank++;
    }
  }
  if (rank < n) return { status: 'infinite' };
  return { status: 'unique', roots: M.map(row => Math.abs(row[n]) < 1e-12 ? 0 : row[n]) };
}

// Polynomial Solver (Degree 2, 3, 4)
// coeffs = [a_n, a_{n-1}, ..., a_0]
export function solvePolynomial(coeffs) {
  // Trim leading zeros
  let c = coeffs.map(Number);
  while (c.length > 1 && Math.abs(c[0]) < 1e-12) c.shift();
  const deg = c.length - 1;
  if (deg < 1) throw new Error('Math ERROR');

  if (deg === 1) {
    return { roots: [new Complex(-c[1] / c[0], 0)] };
  }

  if (deg === 2) {
    const [a, b, d] = c;
    const disc = b * b - 4 * a * d;
    const vertexX = -b / (2 * a);
    const vertexY = a * vertexX * vertexX + b * vertexX + d;
    const extremum = { type: a > 0 ? 'Min' : 'Max', x: vertexX, y: vertexY };
    if (disc >= 0) {
      const s = Math.sqrt(disc);
      return {
        roots: [new Complex((-b + s) / (2 * a), 0), new Complex((-b - s) / (2 * a), 0)],
        extremum
      };
    } else {
      const s = Math.sqrt(-disc);
      return {
        roots: [new Complex(-b / (2 * a), s / (2 * a)), new Complex(-b / (2 * a), -s / (2 * a))],
        extremum
      };
    }
  }

  // Degree 3 and 4: Durand-Kerner method on monic polynomial (converges rapidly to all real & complex roots)
  const lead = c[0];
  const monic = c.map(v => v / lead);
  const evalPoly = (z) => {
    let acc = new Complex(monic[0], 0);
    for (let i = 1; i <= deg; i++) {
      acc = acc.mul(z).add(new Complex(monic[i], 0));
    }
    return acc;
  };

  // Starting points on a circle with slight asymmetry
  const roots = [];
  const radius = 1 + Math.max(...monic.slice(1).map(Math.abs));
  for (let i = 0; i < deg; i++) {
    const angle = (2 * Math.PI * i) / deg + 0.1234;
    roots.push(new Complex(radius * Math.cos(angle), radius * Math.sin(angle)));
  }

  for (let iter = 0; iter < 500; iter++) {
    let maxDiff = 0;
    for (let i = 0; i < deg; i++) {
      let denom = new Complex(1, 0);
      for (let j = 0; j < deg; j++) {
        if (i !== j) denom = denom.mul(roots[i].sub(roots[j]));
      }
      const delta = evalPoly(roots[i]).div(denom);
      roots[i] = roots[i].sub(delta);
      maxDiff = Math.max(maxDiff, delta.abs());
    }
    if (maxDiff < 1e-12) break;
  }

  // Clean tiny imaginary parts and sort real roots first descending
  const cleaned = roots.map(r => new Complex(
    Math.abs(r.re) < 1e-10 ? 0 : r.re,
    Math.abs(r.im) < 1e-8 ? 0 : r.im
  ));
  cleaned.sort((a, b) => {
    const aReal = a.im === 0 ? 0 : 1;
    const bReal = b.im === 0 ? 0 : 1;
    if (aReal !== bReal) return aReal - bReal;
    return b.re - a.re;
  });

  return { roots: cleaned };
}

// ==================== INEQUALITY SOLVER (MODE B) ====================
// op: '>' | '<' | '>=' | '<='
export function solveInequality(coeffs, op) {
  const { roots } = solvePolynomial(coeffs);
  const realRoots = roots
    .filter(r => Math.abs(r.im) < 1e-7)
    .map(r => r.re)
    .sort((a, b) => a - b);

  // Deduplicate close roots
  const uniq = [];
  for (const r of realRoots) {
    if (uniq.length === 0 || Math.abs(r - uniq[uniq.length - 1]) > 1e-6) {
      uniq.push(r);
    }
  }

  const evalP = (x) => coeffs.reduce((acc, c) => acc * x + c, 0);
  const check = (val) => {
    if (op === '>') return val > 1e-10;
    if (op === '<') return val < -1e-10;
    if (op === '>=') return val >= -1e-10;
    return val <= 1e-10;
  };
  const inclusive = op === '>=' || op === '<=';

  const intervals = [];
  const points = [-Infinity, ...uniq, Infinity];
  for (let i = 0; i < points.length - 1; i++) {
    const lo = points[i], hi = points[i + 1];
    let testX;
    if (lo === -Infinity && hi === Infinity) testX = 0;
    else if (lo === -Infinity) testX = hi - 1;
    else if (hi === Infinity) testX = lo + 1;
    else testX = (lo + hi) / 2;

    if (check(evalP(testX))) {
      intervals.push({ lo, hi, loInc: inclusive && lo !== -Infinity, hiInc: inclusive && hi !== Infinity });
    }
  }

  // Merge adjacent intervals if inclusive
  const merged = [];
  for (const iv of intervals) {
    if (merged.length > 0 && inclusive && Math.abs(merged[merged.length - 1].hi - iv.lo) < 1e-7) {
      merged[merged.length - 1].hi = iv.hi;
      merged[merged.length - 1].hiInc = iv.hiInc;
    } else {
      merged.push({ ...iv });
    }
  }

  // Also check isolated roots for >= or <=
  if (inclusive) {
    for (const r of uniq) {
      const covered = merged.some(iv => r >= iv.lo - 1e-7 && r <= iv.hi + 1e-7);
      if (!covered) merged.push({ lo: r, hi: r, loInc: true, hiInc: true, point: true });
    }
    merged.sort((a, b) => a.lo - b.lo);
  }

  if (merged.length === 0) return 'Vô nghiệm (No Solution)';
  if (merged.length === 1 && merged[0].lo === -Infinity && merged[0].hi === Infinity) {
    return 'Mọi số thực (All Real Numbers)';
  }

  return merged.map(iv => {
    if (iv.point) return `x = ${formatDecimal(iv.lo)}`;
    const loS = iv.lo === -Infinity ? '' : `${formatDecimal(iv.lo)} ${iv.loInc ? '≤' : '<'} `;
    const hiS = iv.hi === Infinity ? '' : ` ${iv.hiInc ? '≤' : '<'} ${formatDecimal(iv.hi)}`;
    return `${loS}x${hiS}`;
  }).join(' , ');
}

// ==================== MATRIX & VECTOR (MODES 4 & 5) ====================
export function matAdd(A, B, sign = 1) {
  if (A.length !== B.length || A[0].length !== B[0].length) throw new Error('Dimension ERROR');
  return A.map((row, i) => row.map((v, j) => v + sign * B[i][j]));
}

export function matMul(A, B) {
  if (A[0].length !== B.length) throw new Error('Dimension ERROR');
  const res = Array.from({ length: A.length }, () => Array(B[0].length).fill(0));
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < B[0].length; j++) {
      let s = 0;
      for (let k = 0; k < B.length; k++) s += A[i][k] * B[k][j];
      res[i][j] = Math.abs(s) < 1e-12 ? 0 : s;
    }
  }
  return res;
}

export function matTranspose(A) {
  return A[0].map((_, j) => A.map(row => row[j]));
}

export function matDet(A) {
  const n = A.length;
  if (n !== A[0].length) throw new Error('Dimension ERROR');
  const M = A.map(r => [...r]);
  let det = 1;
  for (let i = 0; i < n; i++) {
    let pivot = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(M[r][i]) > Math.abs(M[pivot][i])) pivot = r;
    }
    if (Math.abs(M[pivot][i]) < 1e-12) return 0;
    if (pivot !== i) {
      [M[i], M[pivot]] = [M[pivot], M[i]];
      det = -det;
    }
    det *= M[i][i];
    for (let r = i + 1; r < n; r++) {
      const f = M[r][i] / M[i][i];
      for (let c = i; c < n; c++) M[r][c] -= f * M[i][c];
    }
  }
  return Math.abs(det) < 1e-12 ? 0 : det;
}

export function matInv(A) {
  const n = A.length;
  if (n !== A[0].length) throw new Error('Dimension ERROR');
  const M = A.map((row, i) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  ]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) < 1e-12) throw new Error('Math ERROR');
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const d = M[col][col];
    for (let j = 0; j < 2 * n; j++) M[col][j] /= d;
    for (let r = 0; r < n; r++) {
      if (r !== col) {
        const f = M[r][col];
        for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[col][j];
      }
    }
  }
  return M.map(row => row.slice(n).map(v => (Math.abs(v) < 1e-12 ? 0 : v)));
}

export function vecDot(a, b) {
  if (a.length !== b.length) throw new Error('Dimension ERROR');
  return a.reduce((acc, v, i) => acc + v * b[i], 0);
}

export function vecCross(a, b) {
  const a3 = [a[0] || 0, a[1] || 0, a[2] || 0];
  const b3 = [b[0] || 0, b[1] || 0, b[2] || 0];
  return [
    a3[1] * b3[2] - a3[2] * b3[1],
    a3[2] * b3[0] - a3[0] * b3[2],
    a3[0] * b3[1] - a3[1] * b3[0]
  ];
}

export function vecNorm(a) {
  return Math.hypot(...a);
}

export function vecAngle(a, b, angleMode = 'DEG') {
  const na = vecNorm(a), nb = vecNorm(b);
  if (na < 1e-12 || nb < 1e-12) throw new Error('Math ERROR');
  const cosT = Math.max(-1, Math.min(1, vecDot(a, b) / (na * nb)));
  return fromRad(Math.acos(cosT), angleMode);
}

// ==================== STATISTICS (MODE 6) ====================
export function computeStats1Var(xs, freqs = null) {
  const expanded = [];
  let n = 0, sumX = 0, sumX2 = 0;
  for (let i = 0; i < xs.length; i++) {
    const f = freqs ? freqs[i] : 1;
    if (f <= 0) continue;
    n += f;
    sumX += xs[i] * f;
    sumX2 += xs[i] * xs[i] * f;
    for (let k = 0; k < Math.min(Math.round(f), 1000); k++) expanded.push(xs[i]);
  }
  if (n === 0) throw new Error('Math ERROR');
  const mean = sumX / n;
  const varPop = Math.max(0, sumX2 / n - mean * mean);
  const sigma = Math.sqrt(varPop);
  const sx = n > 1 ? Math.sqrt((sumX2 - n * mean * mean) / (n - 1)) : 0;
  expanded.sort((a, b) => a - b);
  const medianOf = (arr) => {
    const m = arr.length;
    if (m === 0) return 0;
    return m % 2 === 1 ? arr[(m - 1) / 2] : (arr[m / 2 - 1] + arr[m / 2]) / 2;
  };
  const mid = Math.floor(expanded.length / 2);
  const lower = expanded.slice(0, mid);
  const upper = expanded.length % 2 === 0 ? expanded.slice(mid) : expanded.slice(mid + 1);
  return {
    n, mean, sumX, sumX2, varPop, sigma, sx,
    min: expanded[0],
    q1: medianOf(lower),
    med: medianOf(expanded),
    q3: medianOf(upper),
    max: expanded[expanded.length - 1]
  };
}

export function computeLinearRegression(xs, ys) {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) throw new Error('Math ERROR');
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
  for (let i = 0; i < n; i++) {
    sx += xs[i]; sy += ys[i];
    sxx += xs[i] * xs[i]; syy += ys[i] * ys[i];
    sxy += xs[i] * ys[i];
  }
  const denom = n * sxx - sx * sx;
  if (Math.abs(denom) < 1e-12) throw new Error('Math ERROR');
  const b = (n * sxy - sx * sy) / denom;
  const a = (sy - b * sx) / n;
  const rDenom = Math.sqrt(denom * (n * syy - sy * sy));
  const r = rDenom < 1e-12 ? 0 : (n * sxy - sx * sy) / rDenom;
  return { a, b, r, r2: r * r };
}

// ==================== DISTRIBUTION (MODE 7) ====================
function erf(x) {
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return sign * y;
}

export function normalPD(x, sigma = 1, mu = 0) {
  if (sigma <= 0) throw new Error('Math ERROR');
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

export function normalCD(lower, upper, sigma = 1, mu = 0) {
  if (sigma <= 0) throw new Error('Math ERROR');
  const cdf = (x) => 0.5 * (1 + erf((x - mu) / (sigma * Math.SQRT2)));
  return Math.max(0, cdf(upper) - cdf(lower));
}

export function binomialPD(k, n, p) {
  if (p < 0 || p > 1 || k < 0 || k > n) throw new Error('Math ERROR');
  return nCr(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
}

export function poissonPD(k, lambda) {
  if (lambda <= 0 || k < 0) throw new Error('Math ERROR');
  return (Math.pow(lambda, k) * Math.exp(-lambda)) / factorial(k);
}

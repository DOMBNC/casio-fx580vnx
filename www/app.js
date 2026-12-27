import {
  Complex, evaluate, toExactDisplay, formatFracHTML, formatDecimal, formatSciHTML,
  toDMS, primeFactorize, solveEquation, solveLinearSystem, solvePolynomial,
  solveInequality, matAdd, matMul, matTranspose, matDet, matInv,
  vecDot, vecCross, vecNorm, vecAngle, computeStats1Var, computeLinearRegression,
  normalPD, normalCD, binomialPD, poissonPD
} from './math-engine.js';

// ==================== STATE ====================
const state = {
  powerOn: true,
  mode: 'CALC', // CALC, CMPLX, BASE, MATRIX, VECTOR, STAT, DIST, SHEET, TABLE, EQN, INEQ, RATIO
  angleMode: 'DEG', // DEG, RAD, GRAD
  numFmt: { format: 'Norm1', digits: 2, digitSep: true },
  lang: 'vi',
  haptic: true,

  shift: false,
  alpha: false,
  stoMode: false,

  expr: '',
  cursor: 0,
  lastResult: 0,
  lastResultExact: null,
  showDecimal: false,
  showMixed: false,
  showDMS: false,
  showPolar: false,
  justEvaluated: false,

  ans: 0,
  preAns: 0,
  vars: { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, x: 0, y: 0, M: 0 },

  history: [],
  historyIdx: -1,

  // Base-N state
  baseRadix: 10, // 10, 16, 2, 8
  baseVal: 0,

  // Overlay state
  overlay: null, // null or { type, ... }

  // Persistent mode data
  matA: [[1, 2], [3, 4]],
  matB: [[5, 6], [7, 8]],
  vctA: [1, 2, 3],
  vctB: [4, 5, 6],
  sheetData: {}
};

// ==================== DOM REFS ====================
const $ = (id) => document.getElementById(id);
const lcdScreen = $('lcdScreen');
const lcdExpr = $('lcdExpr');
const lcdResult = $('lcdResult');
const lcdResultSub = $('lcdResultSub');
const lcdOverlay = $('lcdOverlay');
const stShift = $('stShift');
const stAlpha = $('stAlpha');
const stMem = $('stMem');
const stSto = $('stSto');
const stAngle = $('stAngle');
const stFmt = $('stFmt');
const stMath = $('stMath');
const stMode = $('stMode');
const stArrows = $('stArrows');

// ==================== CONSTANTS & CONVERSIONS ====================
const CONSTANTS = [
  { sym: 'c₀', name: 'Tốc độ ánh sáng', val: 299792458, unit: 'm/s' },
  { sym: 'g', name: 'Gia tốc trọng trường', val: 9.80665, unit: 'm/s²' },
  { sym: 'G', name: 'Hằng số hấp dẫn', val: 6.6743e-11, unit: 'm³/kg·s²' },
  { sym: 'h', name: 'Hằng số Planck', val: 6.62607015e-34, unit: 'J·s' },
  { sym: 'Nₐ', name: 'Số Avogadro', val: 6.02214076e23, unit: 'mol⁻¹' },
  { sym: 'R', name: 'Hằng số khí lý tưởng', val: 8.314462618, unit: 'J/mol·K' },
  { sym: 'k', name: 'Hằng số Boltzmann', val: 1.380649e-23, unit: 'J/K' },
  { sym: 'e₀', name: 'Điện tích nguyên tố', val: 1.602176634e-19, unit: 'C' },
  { sym: 'mₑ', name: 'Khối lượng electron', val: 9.1093837e-31, unit: 'kg' },
  { sym: 'mₚ', name: 'Khối lượng proton', val: 1.67262192e-27, unit: 'kg' },
  { sym: 'ε₀', name: 'Hằng số điện môi', val: 8.8541878128e-12, unit: 'F/m' },
  { sym: 'u', name: 'Đơn vị khối lượng nguyên tử', val: 1.660539066e-27, unit: 'kg' }
];

const CONVERSIONS = [
  { label: 'in → cm', fn: v => v * 2.54 },
  { label: 'cm → in', fn: v => v / 2.54 },
  { label: 'ft → m', fn: v => v * 0.3048 },
  { label: 'mile → km', fn: v => v * 1.609344 },
  { label: 'km/h → m/s', fn: v => v / 3.6 },
  { label: 'm/s → km/h', fn: v => v * 3.6 },
  { label: 'lb → kg', fn: v => v * 0.45359237 },
  { label: '°C → °F', fn: v => v * 9 / 5 + 32 },
  { label: '°F → °C', fn: v => (v - 32) * 5 / 9 },
  { label: 'atm → Pa', fn: v => v * 101325 },
  { label: 'cal → J', fn: v => v * 4.184 },
  { label: 'hp → kW', fn: v => v * 0.74569987 }
];

const MODES_META = [
  { id: '1', code: 'CALC', label: 'Tính toán', en: 'Calculate' },
  { id: '2', code: 'CMPLX', label: 'Số phức', en: 'Complex' },
  { id: '3', code: 'BASE', label: 'Cơ số n', en: 'Base-N' },
  { id: '4', code: 'MATRIX', label: 'Ma trận', en: 'Matrix' },
  { id: '5', code: 'VECTOR', label: 'Véc-tơ', en: 'Vector' },
  { id: '6', code: 'STAT', label: 'Thống kê', en: 'Statistics' },
  { id: '7', code: 'DIST', label: 'Phân phối', en: 'Distrib' },
  { id: '8', code: 'SHEET', label: 'Bảng tính', en: 'Sheet' },
  { id: '9', code: 'TABLE', label: 'Bảng giá trị', en: 'Table' },
  { id: 'A', code: 'EQN', label: 'PT / Hệ PT', en: 'Equation' },
  { id: 'B', code: 'INEQ', label: 'Bất PT', en: 'Inequality' },
  { id: 'C', code: 'RATIO', label: 'Tỉ lệ thức', en: 'Ratio' }
];

// ==================== RENDERING ====================
function renderStatus() {
  lcdScreen.classList.toggle('off', !state.powerOn);
  stShift.classList.toggle('active', state.shift);
  stAlpha.classList.toggle('active', state.alpha);
  stMem.classList.toggle('active', Math.abs(state.vars.M) > 1e-12);
  stSto.classList.toggle('active', state.stoMode);

  stAngle.textContent = state.angleMode === 'DEG' ? 'D' : state.angleMode === 'RAD' ? 'R' : 'G';
  stFmt.textContent = state.numFmt.format === 'Fix' ? `FIX${state.numFmt.digits}`
    : state.numFmt.format === 'Sci' ? `SCI${state.numFmt.digits}` : 'Norm';
  stFmt.classList.toggle('active', state.numFmt.format !== 'Norm1');

  const modeLabels = {
    CALC: '', CMPLX: 'CMPLX', BASE: `BASE-${baseName(state.baseRadix)}`,
    MATRIX: 'MATRIX', VECTOR: 'VECTOR', STAT: 'STAT', DIST: 'DIST',
    SHEET: 'SHEET', TABLE: 'TABLE', EQN: 'EQN', INEQ: 'INEQ', RATIO: 'RATIO'
  };
  stMode.textContent = modeLabels[state.mode] || '';
  stArrows.textContent = state.history.length > 0 ? '▲▼' : '';
}

function baseName(r) {
  return r === 16 ? 'HEX' : r === 2 ? 'BIN' : r === 8 ? 'OCT' : 'DEC';
}

function escapeHTML(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Internal delimiters for Natural-V.P.A.M. vertical stacked fractions
const F_OPEN = '\uE001';
const F_MID = '\uE002';
const F_CLOSE = '\uE003';

function toEvalExpr(s) {
  return s
    .replaceAll(F_OPEN, '((')
    .replaceAll(F_MID, ')/(')
    .replaceAll(F_CLOSE, '))');
}

function findEnclosingFraction(s, pos) {
  // Find innermost [F_OPEN .. F_MID .. F_CLOSE] enclosing pos
  const stack = [];
  for (let i = 0; i < s.length; i++) {
    if (s[i] === F_OPEN) {
      stack.push({ open: i, mid: -1, close: -1 });
    } else if (s[i] === F_MID && stack.length > 0) {
      stack[stack.length - 1].mid = i;
    } else if (s[i] === F_CLOSE && stack.length > 0) {
      const top = stack.pop();
      top.close = i;
      if (pos > top.open && pos <= top.close) {
        return top;
      }
    }
  }
  return null;
}

function renderMathRange(s, start, end, cursorPos, sepAfter) {
  let html = '';
  let i = start;
  while (i < end) {
    if (i === cursorPos) html += '<span class="cursor"></span>';
    if (s[i] === F_OPEN) {
      // Find matching F_MID and F_CLOSE
      let depth = 1, mid = -1, close = -1;
      for (let j = i + 1; j < end; j++) {
        if (s[j] === F_OPEN) depth++;
        else if (s[j] === F_MID && depth === 1) mid = j;
        else if (s[j] === F_CLOSE) {
          depth--;
          if (depth === 0) { close = j; break; }
        }
      }
      if (mid !== -1 && close !== -1) {
        const numEmpty = mid === i + 1;
        const denEmpty = close === mid + 1;
        const numActive = cursorPos === i + 1;
        const denActive = cursorPos === mid + 1;
        const numContent = numEmpty
          ? (numActive ? '<span class="cursor"></span><span class="in-box active"></span>' : '<span class="in-box"></span>')
          : renderMathRange(s, i + 1, mid, cursorPos, sepAfter) + (cursorPos === mid ? '<span class="cursor"></span>' : '');
        const denContent = denEmpty
          ? (denActive ? '<span class="cursor"></span><span class="in-box active"></span>' : '<span class="in-box"></span>')
          : renderMathRange(s, mid + 1, close, cursorPos, sepAfter) + (cursorPos === close ? '<span class="cursor"></span>' : '');
        html += `<span class="in-frac"><span class="in-num" data-pos="${mid}">${numContent}</span><span class="in-den" data-pos="${close}">${denContent}</span></span>`;
        i = close + 1;
        continue;
      }
    }
    html += escapeHTML(s[i]);
    if (sepAfter.has(i)) html += '<span class="d-sep"> </span>';
    i++;
  }
  return html;
}

function renderExpr() {
  const s = state.expr;
  const sep = state.numFmt.digitSep !== false;
  const sepAfter = new Set();
  if (sep) {
    let i = 0;
    while (i < s.length) {
      if (/[0-9]/.test(s[i])) {
        const isFrac = i > 0 && s[i - 1] === '.';
        const start = i;
        while (i < s.length && /[0-9]/.test(s[i])) i++;
        if (!isFrac) {
          const len = i - start;
          for (let k = 0; k < len - 1; k++) {
            const rem = len - 1 - k;
            if (rem % 3 === 0) sepAfter.add(start + k);
          }
        }
      } else {
        i++;
      }
    }
  }

  let html = renderMathRange(s, 0, s.length, state.cursor, sepAfter);
  if (state.cursor === s.length) html += '<span class="cursor"></span>';
  lcdExpr.innerHTML = html;

  // Allow tapping numerator/denominator directly on touchscreen
  lcdExpr.querySelectorAll('.in-num, .in-den').forEach(el => {
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      state.justEvaluated = false;
      state.cursor = Number(el.dataset.pos);
      renderExpr();
    });
  });

  const curEl = lcdExpr.querySelector('.cursor');
  if (curEl) curEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function renderResult(customHTML = null, subText = '') {
  lcdResultSub.textContent = subText;
  if (customHTML !== null) {
    lcdResult.innerHTML = customHTML;
    return;
  }

  const val = state.lastResult;
  if (val && val._pair) {
    lcdResult.textContent = val.label;
    return;
  }

  if (val instanceof Complex) {
    lcdResult.innerHTML = formatSciHTML(val.format(state.numFmt, state.showPolar, state.angleMode));
    return;
  }

  if (typeof val === 'number') {
    if (state.showDMS) {
      lcdResult.textContent = toDMS(val);
      return;
    }
    if (!state.showDecimal && state.lastResultExact && state.numFmt.format.startsWith('Norm')) {
      const sep = state.numFmt.digitSep !== false;
      if (state.showMixed && state.lastResultExact.type === 'frac') {
        lcdResult.innerHTML = formatFracHTML(state.lastResultExact.num, state.lastResultExact.den, true, sep);
      } else if (state.lastResultExact.type === 'int') {
        lcdResult.innerHTML = toExactDisplay(val, sep).html;
      } else if (state.lastResultExact.type === 'frac') {
        lcdResult.innerHTML = formatFracHTML(state.lastResultExact.num, state.lastResultExact.den, false, sep);
      } else {
        lcdResult.innerHTML = state.lastResultExact.html;
      }
      return;
    }
    lcdResult.innerHTML = formatSciHTML(formatDecimal(val, state.numFmt));
    return;
  }

  lcdResult.textContent = String(val ?? '0');
}

function renderAll() {
  renderStatus();
  renderExpr();
  renderResult();
}

// ==================== OVERLAY HELPERS ====================
let activeOverlayInput = null;

function closeOverlay() {
  state.overlay = null;
  activeOverlayInput = null;
  lcdOverlay.classList.add('hidden');
  lcdOverlay.innerHTML = '';
  renderStatus();
}

function showOverlay(html, type = 'generic') {
  state.overlay = { type };
  lcdOverlay.innerHTML = html;
  lcdOverlay.classList.remove('hidden');
  const inputs = lcdOverlay.querySelectorAll('input.ov-input');
  activeOverlayInput = inputs.length > 0 ? inputs[0] : null;
  inputs.forEach(inp => {
    inp.addEventListener('focus', () => { activeOverlayInput = inp; });
    inp.addEventListener('pointerdown', () => { activeOverlayInput = inp; });
  });
  renderStatus();
}

// ==================== MENU (12 MODES) ====================
function openMenu() {
  const tiles = MODES_META.map(m => `
    <button class="ov-tile ${state.mode === m.code ? 'selected' : ''}" data-mode="${m.code}">
      <span class="ov-tile-id">${m.id}</span>
      <span>${state.lang === 'vi' ? m.label : m.en}</span>
    </button>
  `).join('');
  showOverlay(`
    <div class="ov-title">
      <span>MENU (1–9, A–C)</span>
      <span style="font-weight:400;font-size:9.5px">AC: Đóng</span>
    </div>
    <div class="ov-grid">${tiles}</div>
  `, 'MENU');

  lcdOverlay.querySelectorAll('.ov-tile').forEach(btn => {
    btn.addEventListener('click', () => enterMode(btn.dataset.mode));
  });
}

function enterMode(modeCode) {
  state.mode = modeCode;
  closeOverlay();
  state.shift = false;
  state.alpha = false;
  state.stoMode = false;

  if (modeCode === 'CALC' || modeCode === 'CMPLX') {
    state.expr = '';
    state.cursor = 0;
    state.lastResult = 0;
    state.lastResultExact = null;
    renderAll();
    return;
  }
  if (modeCode === 'BASE') { openBaseN(); return; }
  if (modeCode === 'MATRIX') { openMatrixUI(); return; }
  if (modeCode === 'VECTOR') { openVectorUI(); return; }
  if (modeCode === 'STAT') { openStatUI(); return; }
  if (modeCode === 'DIST') { openDistUI(); return; }
  if (modeCode === 'SHEET') { openSheetUI(); return; }
  if (modeCode === 'TABLE') { openTableUI(); return; }
  if (modeCode === 'EQN') { openEqnMenu(); return; }
  if (modeCode === 'INEQ') { openIneqUI(); return; }
  if (modeCode === 'RATIO') { openRatioUI(); return; }
}

// ==================== SETUP (SHIFT + MENU) ====================
function openSetup() {
  showOverlay(`
    <div class="ov-title"><span>CÀI ĐẶT (SETUP)</span><span>AC: Đóng</span></div>
    <div class="ov-list">
      <div class="ov-item" data-act="angle"><span>1: Đơn vị góc</span><span>${state.angleMode}</span></div>
      <div class="ov-item" data-act="fmt"><span>2: Định dạng số</span><span>${state.numFmt.format}</span></div>
      <div class="ov-item" data-act="sep"><span>3: Tách 3 chữ số</span><span>${state.numFmt.digitSep ? 'BẬT' : 'TẮT'}</span></div>
      <div class="ov-item" data-act="haptic"><span>4: Rung phím</span><span>${state.haptic ? 'BẬT' : 'TẮT'}</span></div>
      <div class="ov-item" data-act="lang"><span>5: Ngôn ngữ</span><span>${state.lang === 'vi' ? 'Tiếng Việt' : 'English'}</span></div>
    </div>
  `, 'SETUP');

  lcdOverlay.querySelectorAll('.ov-item').forEach(el => {
    el.addEventListener('click', () => {
      const act = el.dataset.act;
      if (act === 'angle') {
        const order = ['DEG', 'RAD', 'GRAD'];
        state.angleMode = order[(order.indexOf(state.angleMode) + 1) % 3];
      } else if (act === 'fmt') {
        const order = ['Norm1', 'Norm2', 'Fix', 'Sci'];
        const next = order[(order.indexOf(state.numFmt.format) + 1) % 4];
        state.numFmt = { ...state.numFmt, format: next, digits: next === 'Fix' ? 2 : next === 'Sci' ? 3 : 2 };
      } else if (act === 'sep') {
        state.numFmt.digitSep = !state.numFmt.digitSep;
      } else if (act === 'haptic') {
        state.haptic = !state.haptic;
      } else if (act === 'lang') {
        state.lang = state.lang === 'vi' ? 'en' : 'vi';
      }
      openSetup();
      renderAll();
    });
  });
}

// ==================== OPTN MENU ====================
function openOptn() {
  // Context-aware OPTN inside active modes (100% keypad-driven, no screen clicks needed!)
  if (state.overlay) {
    const t = state.overlay.type;
    if (t === 'MATRIX') {
      const ops = [
        { label: '1: MatA + MatB', op: 'add' },
        { label: '2: MatA − MatB', op: 'sub' },
        { label: '3: MatA × MatB', op: 'mul' },
        { label: '4: Det(MatA)', op: 'det' },
        { label: '5: Trn(MatA)', op: 'trn' },
        { label: '6: MatA⁻¹ (Nghịch đảo)', op: 'inv' }
      ];
      const matAVal = $('matAIn')?.value;
      const matBVal = $('matBIn')?.value;
      if (matAVal) state.matA = matAVal.split(';').map(r => r.trim().split(/[\s,]+/).map(Number));
      if (matBVal) state.matB = matBVal.split(';').map(r => r.trim().split(/[\s,]+/).map(Number));
      showOverlay(`
        <div class="ov-title"><span>OPTN: MA TRẬN (1–6)</span><span>AC: Quay lại</span></div>
        <div class="ov-list">${ops.map((o, i) => `<div class="ov-item ${i === 0 ? 'selected' : ''}" data-op="${o.op}">${o.label}</div>`).join('')}</div>
      `, 'OPTN_SUB');
      lcdOverlay.querySelectorAll('.ov-item').forEach(el => {
        el.addEventListener('click', () => {
          openMatrixUI();
          lcdOverlay.querySelector(`[data-op="${el.dataset.op}"]`)?.click();
        });
      });
      return;
    }
    if (t === 'VECTOR') {
      const ops = [
        { label: '1: VctA · VctB (Vô hướng)', op: 'dot' },
        { label: '2: VctA × VctB (Có hướng)', op: 'cross' },
        { label: '3: |VctA|, |VctB| (Độ dài)', op: 'norm' },
        { label: '4: ∠(VctA, VctB) (Góc)', op: 'angle' }
      ];
      const aVal = $('vctAIn')?.value, bVal = $('vctBIn')?.value;
      if (aVal) state.vctA = aVal.trim().split(/[\s,]+/).map(Number);
      if (bVal) state.vctB = bVal.trim().split(/[\s,]+/).map(Number);
      showOverlay(`
        <div class="ov-title"><span>OPTN: VÉC-TƠ (1–4)</span></div>
        <div class="ov-list">${ops.map((o, i) => `<div class="ov-item ${i === 0 ? 'selected' : ''}" data-op="${o.op}">${o.label}</div>`).join('')}</div>
      `, 'OPTN_SUB');
      lcdOverlay.querySelectorAll('.ov-item').forEach(el => {
        el.addEventListener('click', () => {
          openVectorUI();
          lcdOverlay.querySelector(`[data-op="${el.dataset.op}"]`)?.click();
        });
      });
      return;
    }
    if (t === 'DIST') {
      const opts = [
        { label: '1: Normal CD (Lower,Upper,σ,μ)', val: 'ncd', def: '-1, 1, 1, 0' },
        { label: '2: Normal PD (x, σ, μ)', val: 'npd', def: '0, 1, 0' },
        { label: '3: Binomial PD (k, n, p)', val: 'bpd', def: '2, 4, 0.5' },
        { label: '4: Poisson PD (k, λ)', val: 'ppd', def: '2, 3' }
      ];
      showOverlay(`
        <div class="ov-title"><span>OPTN: CHỌN PHÂN PHỐI (1–4)</span></div>
        <div class="ov-list">${opts.map((o, i) => `<div class="ov-item ${i === 0 ? 'selected' : ''}" data-i="${i}">${o.label}</div>`).join('')}</div>
      `, 'OPTN_SUB');
      lcdOverlay.querySelectorAll('.ov-item').forEach(el => {
        el.addEventListener('click', () => {
          const o = opts[Number(el.dataset.i)];
          openDistUI();
          $('distType').value = o.val;
          $('distArgs').value = o.def;
        });
      });
      return;
    }
    if (t === 'INEQ') {
      const ops = [
        { label: '1: P(x) > 0', val: '>' },
        { label: '2: P(x) < 0', val: '<' },
        { label: '3: P(x) ≥ 0', val: '>=' },
        { label: '4: P(x) ≤ 0', val: '<=' }
      ];
      const curC = $('ineqC')?.value || '1, -3, 2';
      showOverlay(`
        <div class="ov-title"><span>OPTN: CHỌN DẤU BẤT PT (1–4)</span></div>
        <div class="ov-list">${ops.map((o, i) => `<div class="ov-item ${i === 0 ? 'selected' : ''}" data-v="${o.val}">${o.label}</div>`).join('')}</div>
      `, 'OPTN_SUB');
      lcdOverlay.querySelectorAll('.ov-item').forEach(el => {
        el.addEventListener('click', () => {
          openIneqUI();
          $('ineqC').value = curC;
          $('ineqOp').value = el.dataset.v;
          $('ineqSolve').click();
        });
      });
      return;
    }
    if (t === 'RATIO') {
      const curA = $('ratA')?.value || '3', curB = $('ratB')?.value || '4', curD = $('ratD')?.value || '12';
      showOverlay(`
        <div class="ov-title"><span>OPTN: DẠNG TỈ LỆ THỨC (1–2)</span></div>
        <div class="ov-list">
          <div class="ov-item selected" data-v="x">1: A : B = X : D</div>
          <div class="ov-item" data-v="c">2: A : B = C : X</div>
        </div>
      `, 'OPTN_SUB');
      lcdOverlay.querySelectorAll('.ov-item').forEach(el => {
        el.addEventListener('click', () => {
          openRatioUI();
          $('ratType').value = el.dataset.v;
          $('ratA').value = curA; $('ratB').value = curB; $('ratD').value = curD;
          $('ratRun').click();
        });
      });
      return;
    }
    if (t === 'EQN_SIM' || t === 'EQN_POLY') {
      openEqnMenu();
      return;
    }
  }

  const items = state.mode === 'CMPLX'
    ? [
        { label: '1: Arg (Góc pha)', ins: 'arg(' },
        { label: '2: Conjg (Liên hợp)', ins: 'conjg(' },
        { label: '3: Chuyển r∠θ ⇔ a+bi', act: 'togglePolar' },
        { label: '4: Phần thực Re / Ảo Im', ins: 're(' }
      ]
    : [
        { label: '1: Hàm Hyperbolic (sinh/cosh/tanh)', act: 'hyp' },
        { label: '2: Hằng số khoa học (CONST)', act: 'const' },
        { label: '3: Chuyển đổi đơn vị (CONV)', act: 'conv' },
        { label: '4: Xem biến nhớ (A–F, x, y, M)', act: 'recall' }
      ];

  showOverlay(`
    <div class="ov-title"><span>OPTN</span><span>AC: Đóng</span></div>
    <div class="ov-list">
      ${items.map((it, idx) => `<div class="ov-item ${idx === 0 ? 'selected' : ''}" data-idx="${idx}">${it.label}</div>`).join('')}
    </div>
  `, 'OPTN');

  lcdOverlay.querySelectorAll('.ov-item').forEach(el => {
    el.addEventListener('click', () => {
      const item = items[Number(el.dataset.idx)];
      closeOverlay();
      if (item.ins) { insertText(item.ins); return; }
      if (item.act === 'togglePolar') { state.showPolar = !state.showPolar; renderResult(); }
      if (item.act === 'hyp') openHypMenu();
      if (item.act === 'const') openConstMenu();
      if (item.act === 'conv') openConvMenu();
      if (item.act === 'recall') openRecallMenu();
    });
  });
}

function openHypMenu() {
  const fns = ['sinh(', 'cosh(', 'tanh(', 'asinh(', 'acosh(', 'atanh('];
  showOverlay(`
    <div class="ov-title"><span>Hàm Hyperbolic</span><span>AC: Đóng</span></div>
    <div class="ov-list">
      ${fns.map((f, i) => `<div class="ov-item" data-fn="${f}">${i + 1}: ${f.slice(0, -1)}</div>`).join('')}
    </div>
  `, 'HYP');
  lcdOverlay.querySelectorAll('.ov-item').forEach(el => {
    el.addEventListener('click', () => { closeOverlay(); insertText(el.dataset.fn); });
  });
}

function openConstMenu() {
  showOverlay(`
    <div class="ov-title"><span>Hằng số khoa học (CONST)</span><span>AC: Đóng</span></div>
    <div class="ov-list">
      ${CONSTANTS.map((c, i) => `
        <div class="ov-item" data-i="${i}">
          <span>${c.sym}: ${c.name}</span>
          <span style="font-size:10px">${c.val.toExponential(3)}</span>
        </div>`).join('')}
    </div>
  `, 'CONST');
  lcdOverlay.querySelectorAll('.ov-item').forEach(el => {
    el.addEventListener('click', () => {
      const c = CONSTANTS[Number(el.dataset.i)];
      closeOverlay();
      insertText(String(c.val));
    });
  });
}

function openConvMenu() {
  const baseVal = typeof state.lastResult === 'number' ? state.lastResult : 1;
  showOverlay(`
    <div class="ov-title"><span>Đổi đơn vị (CONV) — Giá trị: ${formatDecimal(baseVal)}</span></div>
    <div class="ov-list">
      ${CONVERSIONS.map((c, i) => `
        <div class="ov-item" data-i="${i}">
          <span>${c.label}</span>
          <span>${formatDecimal(c.fn(baseVal))}</span>
        </div>`).join('')}
    </div>
  `, 'CONV');
  lcdOverlay.querySelectorAll('.ov-item').forEach(el => {
    el.addEventListener('click', () => {
      const c = CONVERSIONS[Number(el.dataset.i)];
      state.lastResult = c.fn(baseVal);
      state.ans = state.lastResult;
      state.lastResultExact = toExactDisplay(state.lastResult);
      closeOverlay();
      renderResult(null, c.label);
    });
  });
}

function openRecallMenu() {
  const keys = ['A', 'B', 'C', 'D', 'E', 'F', 'x', 'y', 'M'];
  showOverlay(`
    <div class="ov-title"><span>Biến nhớ (RECALL)</span><span>AC: Đóng</span></div>
    <div class="ov-list">
      ${keys.map(k => `<div class="ov-item" data-v="${k}"><span>${k} =</span><span>${formatDecimal(state.vars[k])}</span></div>`).join('')}
    </div>
  `, 'RECALL');
  lcdOverlay.querySelectorAll('.ov-item').forEach(el => {
    el.addEventListener('click', () => { closeOverlay(); insertText(el.dataset.v); });
  });
}

function openResetMenu() {
  showOverlay(`
    <div class="ov-title"><span>KHỞI TẠO LẠI (RESET)</span></div>
    <div class="ov-list">
      <div class="ov-item" data-r="setup">1: Cài đặt (Setup Data)</div>
      <div class="ov-item" data-r="mem">2: Bộ nhớ biến (Memory)</div>
      <div class="ov-item" data-r="all">3: Khởi tạo tất cả (Initialize All)</div>
    </div>
  `, 'RESET');
  lcdOverlay.querySelectorAll('.ov-item').forEach(el => {
    el.addEventListener('click', () => {
      const r = el.dataset.r;
      if (r === 'setup' || r === 'all') {
        state.angleMode = 'DEG';
        state.numFmt = { format: 'Norm1', digits: 2 };
      }
      if (r === 'mem' || r === 'all') {
        for (const k of Object.keys(state.vars)) state.vars[k] = 0;
        state.ans = 0; state.preAns = 0; state.history = [];
      }
      if (r === 'all') {
        state.mode = 'CALC';
        state.expr = ''; state.cursor = 0; state.lastResult = 0; state.lastResultExact = null;
      }
      closeOverlay();
      renderAll();
    });
  });
}

// ==================== MODE 3: BASE-N ====================
function parseBaseInput(raw, radix) {
  const clean = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!clean) return 0;
  const re = radix === 2 ? /^-?[01]+$/ : radix === 8 ? /^-?[0-7]+$/ : radix === 10 ? /^-?[0-9]+$/ : /^-?[0-9A-F]+$/;
  if (!re.test(clean)) return NaN;
  return parseInt(clean, radix);
}

function updateBaseOutputs(val) {
  const v = Math.trunc(val);
  const u32 = v >>> 0;
  const decEl = $('baseOutDec'), hexEl = $('baseOutHex'), binEl = $('baseOutBin'), octEl = $('baseOutOct');
  if (decEl) decEl.textContent = String(v);
  if (hexEl) hexEl.textContent = u32.toString(16).toUpperCase();
  if (binEl) binEl.textContent = u32.toString(2);
  if (octEl) octEl.textContent = u32.toString(8);
}

function openBaseN() {
  const v = Math.trunc(state.baseVal);
  const u32 = v >>> 0;
  showOverlay(`
    <div class="ov-title">
      <span>BASE-N (${baseName(state.baseRadix)})</span>
      <span style="font-size:9px">x²:DEC x□:HEX log:BIN ln:OCT</span>
    </div>
    <div class="ov-form">
      <div class="ov-row">
        <button class="ov-btn ${state.baseRadix === 10 ? '' : 'sec'}" data-b="10">DEC</button>
        <button class="ov-btn ${state.baseRadix === 16 ? '' : 'sec'}" data-b="16">HEX</button>
        <button class="ov-btn ${state.baseRadix === 2 ? '' : 'sec'}" data-b="2">BIN</button>
        <button class="ov-btn ${state.baseRadix === 8 ? '' : 'sec'}" data-b="8">OCT</button>
      </div>
      <div class="ov-row">
        <input class="ov-input wide" id="baseIn" value="${u32.toString(state.baseRadix).toUpperCase()}" placeholder="Nhập số..." />
        <button class="ov-btn" id="baseApply">Đổi</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 6px;font-size:10.5px;line-height:1.25">
        <div><b>DEC:</b> <span id="baseOutDec">${v}</span></div>
        <div><b>HEX:</b> <span id="baseOutHex">${u32.toString(16).toUpperCase()}</span></div>
        <div style="grid-column:span 2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>BIN:</b> <span id="baseOutBin">${u32.toString(2)}</span></div>
        <div style="grid-column:span 2"><b>OCT:</b> <span id="baseOutOct">${u32.toString(8)}</span></div>
      </div>
    </div>
  `, 'BASE');

  const syncFromInput = () => {
    const parsed = parseBaseInput($('baseIn').value, state.baseRadix);
    if (!Number.isNaN(parsed)) {
      state.baseVal = parsed;
      updateBaseOutputs(parsed);
    }
  };

  lcdOverlay.querySelectorAll('[data-b]').forEach(btn => {
    btn.addEventListener('click', () => {
      syncFromInput();
      state.baseRadix = Number(btn.dataset.b);
      openBaseN();
    });
  });

  $('baseIn').addEventListener('input', syncFromInput);
  const apply = () => {
    const parsed = parseBaseInput($('baseIn').value, state.baseRadix);
    if (!Number.isNaN(parsed)) {
      state.baseVal = parsed;
      openBaseN();
    } else {
      $('baseOutDec').textContent = 'Syntax ERROR';
    }
  };
  $('baseApply').addEventListener('click', apply);
  $('baseIn').addEventListener('keydown', e => { if (e.key === 'Enter') apply(); });
}

// ==================== MODE 4: MATRIX ====================
function openMatrixUI(resultText = '') {
  const fmtMat = (M) => M.map(r => `[ ${r.map(v => formatDecimal(v)).join('  ')} ]`).join('<br>');
  showOverlay(`
    <div class="ov-title"><span>MA TRẬN (MATRIX 2×2 / 3×3)</span><span>MENU: Thoát</span></div>
    <div class="ov-form">
      <div class="ov-row">
        <label>MatA:</label>
        <input class="ov-input wide" id="matAIn" value="${state.matA.map(r => r.join(',')).join('; ')}" />
      </div>
      <div class="ov-row">
        <label>MatB:</label>
        <input class="ov-input wide" id="matBIn" value="${state.matB.map(r => r.join(',')).join('; ')}" />
      </div>
      <div class="ov-row">
        <button class="ov-btn" data-op="add">A+B</button>
        <button class="ov-btn" data-op="sub">A−B</button>
        <button class="ov-btn" data-op="mul">A×B</button>
        <button class="ov-btn sec" data-op="det">Det(A)</button>
        <button class="ov-btn sec" data-op="trn">Trn(A)</button>
        <button class="ov-btn sec" data-op="inv">A⁻¹</button>
      </div>
      <div id="matOut" style="font-size:11px;font-weight:700;margin-top:2px"></div>
    </div>
  `, 'MATRIX');

  const parseMat = (s) => s.split(';').map(r => r.trim().split(/[\s,]+/).map(Number));
  lcdOverlay.querySelectorAll('[data-op]').forEach(btn => {
    btn.addEventListener('click', () => {
      try {
        state.matA = parseMat($('matAIn').value);
        state.matB = parseMat($('matBIn').value);
        const op = btn.dataset.op;
        let out = '';
        if (op === 'add') out = `A+B =<br>${fmtMat(matAdd(state.matA, state.matB, 1))}`;
        else if (op === 'sub') out = `A−B =<br>${fmtMat(matAdd(state.matA, state.matB, -1))}`;
        else if (op === 'mul') out = `A×B =<br>${fmtMat(matMul(state.matA, state.matB))}`;
        else if (op === 'det') out = `Det(A) = ${formatDecimal(matDet(state.matA))}`;
        else if (op === 'trn') out = `Trn(A) =<br>${fmtMat(matTranspose(state.matA))}`;
        else if (op === 'inv') out = `A⁻¹ =<br>${fmtMat(matInv(state.matA))}`;
        const outEl = $('matOut');
        outEl.style.borderTop = '1px dashed #172017';
        outEl.style.paddingTop = '3px';
        outEl.innerHTML = out;
        lcdOverlay.scrollTop = lcdOverlay.scrollHeight;
      } catch (e) {
        $('matOut').textContent = e.message;
        lcdOverlay.scrollTop = lcdOverlay.scrollHeight;
      }
    });
  });
}

// ==================== MODE 5: VECTOR ====================
function openVectorUI() {
  showOverlay(`
    <div class="ov-title"><span>VÉC-TƠ (VECTOR 2D/3D)</span><span>MENU: Thoát</span></div>
    <div class="ov-form">
      <div class="ov-row">
        <label>VctA:</label>
        <input class="ov-input wide" id="vctAIn" value="${state.vctA.join(', ')}" />
      </div>
      <div class="ov-row">
        <label>VctB:</label>
        <input class="ov-input wide" id="vctBIn" value="${state.vctB.join(', ')}" />
      </div>
      <div class="ov-row">
        <button class="ov-btn" data-op="dot">A·B</button>
        <button class="ov-btn" data-op="cross">A×B</button>
        <button class="ov-btn sec" data-op="norm">|A|</button>
        <button class="ov-btn sec" data-op="angle">∠(A,B)</button>
      </div>
      <div id="vctOut" style="font-size:11.5px;font-weight:700"></div>
    </div>
  `, 'VECTOR');

  const parseV = (s) => s.trim().split(/[\s,]+/).map(Number);
  lcdOverlay.querySelectorAll('[data-op]').forEach(btn => {
    btn.addEventListener('click', () => {
      try {
        state.vctA = parseV($('vctAIn').value);
        state.vctB = parseV($('vctBIn').value);
        const op = btn.dataset.op;
        let out = '';
        if (op === 'dot') out = `A·B = ${formatDecimal(vecDot(state.vctA, state.vctB))}`;
        else if (op === 'cross') out = `A×B = (${vecCross(state.vctA, state.vctB).map(v => formatDecimal(v)).join(', ')})`;
        else if (op === 'norm') out = `|A| = ${formatDecimal(vecNorm(state.vctA))}, |B| = ${formatDecimal(vecNorm(state.vctB))}`;
        else if (op === 'angle') out = `∠(A,B) = ${formatDecimal(vecAngle(state.vctA, state.vctB, state.angleMode))} ${state.angleMode}`;
        $('vctOut').textContent = out;
      } catch (e) {
        $('vctOut').textContent = e.message;
      }
    });
  });
}

// ==================== MODE 6: STATISTICS ====================
function openStatUI() {
  showOverlay(`
    <div class="ov-title"><span>THỐNG KÊ (STAT)</span><span>MENU: Thoát</span></div>
    <div class="ov-form">
      <div class="ov-row">
        <label>X:</label>
        <input class="ov-input wide" id="statX" value="2, 4, 6, 8, 10" />
      </div>
      <div class="ov-row">
        <label>Y (tùy chọn):</label>
        <input class="ov-input wide" id="statY" placeholder="Để trống nếu 1-Biến" />
      </div>
      <div class="ov-row">
        <button class="ov-btn" id="stat1Btn">1-Biến</button>
        <button class="ov-btn sec" id="stat2Btn">Hồi quy y=a+bx</button>
      </div>
      <div id="statOut" style="font-size:10.5px;line-height:1.35"></div>
    </div>
  `, 'STAT');

  const parseArr = (s) => s.trim().split(/[\s,;]+/).filter(Boolean).map(Number);
  $('stat1Btn').addEventListener('click', () => {
    try {
      const r = computeStats1Var(parseArr($('statX').value));
      $('statOut').innerHTML =
        `n=${r.n} | x̄=${formatDecimal(r.mean)} | Σx=${formatDecimal(r.sumX)}<br>` +
        `σx=${formatDecimal(r.sigma)} | sx=${formatDecimal(r.sx)}<br>` +
        `min=${r.min} Q1=${r.q1} Med=${r.med} Q3=${r.q3} max=${r.max}`;
    } catch (e) { $('statOut').textContent = e.message; }
  });
  $('stat2Btn').addEventListener('click', () => {
    try {
      const r = computeLinearRegression(parseArr($('statX').value), parseArr($('statY').value));
      $('statOut').innerHTML =
        `a = ${formatDecimal(r.a)} | b = ${formatDecimal(r.b)}<br>` +
        `r = ${formatDecimal(r.r)} | r² = ${formatDecimal(r.r2)}`;
    } catch (e) { $('statOut').textContent = e.message; }
  });
}

// ==================== MODE 7: DISTRIBUTION ====================
function openDistUI() {
  showOverlay(`
    <div class="ov-title"><span>PHÂN PHỐI (DISTRIBUTION)</span></div>
    <div class="ov-form">
      <div class="ov-row">
        <select class="ov-input wide" id="distType">
          <option value="ncd">Normal CD (Lower, Upper, σ, μ)</option>
          <option value="npd">Normal PD (x, σ, μ)</option>
          <option value="bpd">Binomial PD (k, n, p)</option>
          <option value="ppd">Poisson PD (k, λ)</option>
        </select>
      </div>
      <div class="ov-row">
        <input class="ov-input wide" id="distArgs" value="-1, 1, 1, 0" placeholder="Tham số cách bằng dấu phẩy" />
        <button class="ov-btn" id="distRun">Tính</button>
      </div>
      <div id="distOut" style="font-size:12px;font-weight:700"></div>
    </div>
  `, 'DIST');

  $('distRun').addEventListener('click', () => {
    try {
      const t = $('distType').value;
      const a = $('distArgs').value.split(',').map(s => Number(s.trim()));
      let res = 0;
      if (t === 'ncd') res = normalCD(a[0], a[1], a[2] ?? 1, a[3] ?? 0);
      else if (t === 'npd') res = normalPD(a[0], a[1] ?? 1, a[2] ?? 0);
      else if (t === 'bpd') res = binomialPD(a[0], a[1], a[2]);
      else if (t === 'ppd') res = poissonPD(a[0], a[1]);
      $('distOut').textContent = `P = ${formatDecimal(res)}`;
    } catch (e) { $('distOut').textContent = e.message; }
  });
}

// ==================== MODE 8: SPREADSHEET ====================
function openSheetUI() {
  const cols = ['A', 'B', 'C'];
  const rows = [1, 2, 3, 4];
  const cellId = (c, r) => `${c}${r}`;
  let table = '<table class="ov-table"><tr><th></th>' + cols.map(c => `<th>${c}</th>`).join('') + '</tr>';
  for (const r of rows) {
    table += `<tr><th>${r}</th>`;
    for (const c of cols) {
      const id = cellId(c, r);
      const val = state.sheetData[id] ?? '';
      table += `<td><input class="ov-input sm" data-cell="${id}" value="${val}" style="width:100%;border:none;background:transparent" /></td>`;
    }
    table += '</tr>';
  }
  table += '</table>';
  showOverlay(`
    <div class="ov-title">
      <span>BẢNG TÍNH (SHEET)</span>
      <span style="display:flex;gap:3px">
        <button class="ov-btn sec" id="sheetInsEq" title="Nhập dấu = cho công thức">Chèn =</button>
        <button class="ov-btn" id="sheetEval">Tính (=)</button>
      </span>
    </div>
    ${table}
  `, 'SHEET');

  $('sheetInsEq').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (activeOverlayInput) {
      if (!activeOverlayInput.value.startsWith('=')) {
        activeOverlayInput.value = '=' + activeOverlayInput.value;
      }
      activeOverlayInput.focus();
    }
  });

  $('sheetEval').addEventListener('click', () => {
    const raw = {};
    lcdOverlay.querySelectorAll('[data-cell]').forEach(inp => {
      raw[inp.dataset.cell] = inp.value.trim();
    });
    const nums = {};
    for (const [k, v] of Object.entries(raw)) {
      if (v && !v.startsWith('=')) nums[k] = Number(v) || 0;
    }
    for (const [k, v] of Object.entries(raw)) {
      if (v.startsWith('=')) {
        try {
          const expr = v.slice(1).replace(/[A-C][1-4]/g, m => String(nums[m] ?? 0));
          const res = evaluate(expr, { angleMode: state.angleMode });
          raw[k] = formatDecimal(res);
          nums[k] = res;
        } catch { raw[k] = 'ERR'; }
      }
    }
    state.sheetData = raw;
    openSheetUI();
  });
}

// ==================== MODE 9: TABLE ====================
function openTableUI() {
  showOverlay(`
    <div class="ov-title"><span>BẢNG GIÁ TRỊ f(x), g(x)</span></div>
    <div class="ov-form">
      <div class="ov-row">
        <label>f(x)=</label>
        <input class="ov-input wide" id="tblFx" value="x^2 - 2x - 3" />
      </div>
      <div class="ov-row">
        <label>g(x)=</label>
        <input class="ov-input wide" id="tblGx" placeholder="(tùy chọn)" />
      </div>
      <div class="ov-row">
        <label>Từ</label><input class="ov-input sm" id="tblStart" value="-2" />
        <label>Đến</label><input class="ov-input sm" id="tblEnd" value="4" />
        <label>Bước</label><input class="ov-input sm" id="tblStep" value="1" />
        <button class="ov-btn" id="tblRun">=</button>
      </div>
      <div id="tblOut"></div>
    </div>
  `, 'TABLE');

  $('tblRun').addEventListener('click', () => {
    try {
      const fx = $('tblFx').value.trim();
      const gx = $('tblGx').value.trim();
      const start = Number($('tblStart').value);
      const end = Number($('tblEnd').value);
      const step = Number($('tblStep').value);
      if (!(step > 0) || (end - start) / step > 45) throw new Error('Range ERROR');
      let html = `<table class="ov-table"><tr><th>x</th><th>f(x)</th>${gx ? '<th>g(x)</th>' : ''}</tr>`;
      for (let x = start; x <= end + 1e-9; x += step) {
        const cx = Math.abs(x) < 1e-12 ? 0 : Math.round(x * 1e9) / 1e9;
        const fv = evaluate(fx, { angleMode: state.angleMode, vars: { ...state.vars, x: cx, X: cx } });
        let gvStr = '';
        if (gx) {
          const gv = evaluate(gx, { angleMode: state.angleMode, vars: { ...state.vars, x: cx, X: cx } });
          gvStr = `<td>${formatDecimal(gv)}</td>`;
        }
        html += `<tr><td>${formatDecimal(cx)}</td><td>${formatDecimal(fv)}</td>${gvStr}</tr>`;
      }
      html += '</table>';
      $('tblOut').innerHTML = html;
    } catch (e) {
      $('tblOut').textContent = e.message;
    }
  });
}

// ==================== MODE A: EQUATION / FUNC ====================
function openEqnMenu() {
  showOverlay(`
    <div class="ov-title"><span>PHƯƠNG TRÌNH / HỆ PT</span></div>
    <div class="ov-list">
      <div class="ov-item" data-eq="sim2">1: Hệ phương trình 2 ẩn (x, y)</div>
      <div class="ov-item" data-eq="sim3">2: Hệ phương trình 3 ẩn (x, y, z)</div>
      <div class="ov-item" data-eq="sim4">3: Hệ phương trình 4 ẩn (x, y, z, t)</div>
      <div class="ov-item" data-eq="poly2">4: PT bậc 2 (ax² + bx + c = 0)</div>
      <div class="ov-item" data-eq="poly3">5: PT bậc 3 (ax³ + bx² + cx + d = 0)</div>
      <div class="ov-item" data-eq="poly4">6: PT bậc 4 (ax⁴ + bx³ + cx² + dx + e = 0)</div>
    </div>
  `, 'EQN');

  lcdOverlay.querySelectorAll('.ov-item').forEach(el => {
    el.addEventListener('click', () => {
      const t = el.dataset.eq;
      if (t.startsWith('sim')) openSimEqn(Number(t.slice(3)));
      else openPolyEqn(Number(t.slice(4)));
    });
  });
}

function openSimEqn(n) {
  const names = ['x', 'y', 'z', 't'].slice(0, n);
  let rows = '';
  for (let i = 0; i < n; i++) {
    rows += `<div class="ov-row">`;
    for (let j = 0; j < n; j++) {
      rows += `<input class="ov-input sm" id="s_${i}_${j}" value="${i === j ? 1 : 0}" /><span>${names[j]}${j < n - 1 ? '+' : '='}</span>`;
    }
    rows += `<input class="ov-input sm" id="sb_${i}" value="${i + 1}" /></div>`;
  }
  showOverlay(`
    <div class="ov-title"><span>Hệ PT ${n} ẩn</span><button class="ov-btn sec" id="eqnBack">Quay lại</button></div>
    <div class="ov-form">
      ${rows}
      <div class="ov-row"><button class="ov-btn" id="simSolve">Giải (=)</button></div>
      <div id="simOut" style="font-size:11.5px;font-weight:700"></div>
    </div>
  `, 'EQN_SIM');

  $('eqnBack').addEventListener('click', openEqnMenu);
  $('simSolve').addEventListener('click', () => {
    const A = [], b = [];
    for (let i = 0; i < n; i++) {
      const row = [];
      for (let j = 0; j < n; j++) row.push(Number($(`s_${i}_${j}`).value) || 0);
      A.push(row);
      b.push(Number($(`sb_${i}`).value) || 0);
    }
    const res = solveLinearSystem(A, b);
    if (res.status === 'no_solution') $('simOut').textContent = 'Vô nghiệm (No Solution)';
    else if (res.status === 'infinite') $('simOut').textContent = 'Vô số nghiệm (Infinite Sol)';
    else {
      $('simOut').innerHTML = res.roots.map((v, i) => {
        const ex = toExactDisplay(v);
        return `${names[i]} = ${ex ? ex.html : formatDecimal(v)}`;
      }).join(' &nbsp;|&nbsp; ');
    }
  });
}

function openPolyEqn(deg) {
  const labels = deg === 2 ? ['a(x²)', 'b(x)', 'c']
    : deg === 3 ? ['a(x³)', 'b(x²)', 'c(x)', 'd']
    : ['a(x⁴)', 'b(x³)', 'c(x²)', 'd(x)', 'e'];
  const defaults = deg === 2 ? [1, -3, 2] : deg === 3 ? [1, -6, 11, -6] : [1, 0, -5, 0, 4];

  showOverlay(`
    <div class="ov-title"><span>PT Bậc ${deg}</span><button class="ov-btn sec" id="eqnBack">Quay lại</button></div>
    <div class="ov-form">
      <div class="ov-row">
        ${labels.map((l, i) => `<label style="font-size:10px">${l}</label><input class="ov-input sm" id="p_${i}" value="${defaults[i]}" />`).join('')}
      </div>
      <div class="ov-row"><button class="ov-btn" id="polySolve">Giải (=)</button></div>
      <div id="polyOut" style="font-size:11.5px;font-weight:700;line-height:1.4"></div>
    </div>
  `, 'EQN_POLY');

  $('eqnBack').addEventListener('click', openEqnMenu);
  $('polySolve').addEventListener('click', () => {
    try {
      const coeffs = labels.map((_, i) => Number($(`p_${i}`).value) || 0);
      const res = solvePolynomial(coeffs);
      let html = res.roots.map((r, i) => {
        if (Math.abs(r.im) < 1e-8) {
          const ex = toExactDisplay(r.re, state.numFmt.digitSep !== false);
          return `x<sub>${i + 1}</sub>=${ex ? ex.html : formatDecimal(r.re)}`;
        }
        return `x<sub>${i + 1}</sub>=${r.format(state.numFmt)}`;
      }).join(' &nbsp;|&nbsp; ');
      if (res.extremum) {
        html += `<br><span style="font-size:10px;font-weight:600">${res.extremum.type}: x = ${formatDecimal(res.extremum.x)}, y = ${formatDecimal(res.extremum.y)}</span>`;
      }
      $('polyOut').innerHTML = html;
      lcdOverlay.scrollTop = lcdOverlay.scrollHeight;
    } catch (e) { $('polyOut').textContent = e.message; }
  });
}

// ==================== MODE B: INEQUALITY ====================
function openIneqUI() {
  showOverlay(`
    <div class="ov-title"><span>BẤT PHƯƠNG TRÌNH (Bậc 2–4)</span></div>
    <div class="ov-form">
      <div class="ov-row">
        <label>Hệ số (a,b,c...):</label>
        <input class="ov-input wide" id="ineqC" value="1, -3, 2" />
      </div>
      <div class="ov-row">
        <select class="ov-input" id="ineqOp" style="width:76px">
          <option value=">">&gt; 0</option>
          <option value="<">&lt; 0</option>
          <option value=">=">≥ 0</option>
          <option value="<=">≤ 0</option>
        </select>
        <button class="ov-btn" id="ineqSolve">Giải (=)</button>
      </div>
      <div id="ineqOut" style="font-size:11.5px;font-weight:700"></div>
    </div>
  `, 'INEQ');

  $('ineqSolve').addEventListener('click', () => {
    try {
      const c = $('ineqC').value.split(',').map(s => Number(s.trim()));
      const op = $('ineqOp').value;
      $('ineqOut').textContent = solveInequality(c, op);
    } catch (e) { $('ineqOut').textContent = e.message; }
  });
}

// ==================== MODE C: RATIO ====================
function openRatioUI() {
  showOverlay(`
    <div class="ov-title"><span>TỈ LỆ THỨC (RATIO)</span></div>
    <div class="ov-form">
      <div class="ov-row">
        <select class="ov-input wide" id="ratType">
          <option value="x">A : B = X : D</option>
          <option value="c">A : B = C : X</option>
        </select>
      </div>
      <div class="ov-row">
        <label>A</label><input class="ov-input sm" id="ratA" value="3" />
        <label>B</label><input class="ov-input sm" id="ratB" value="4" />
        <label>C/D</label><input class="ov-input sm" id="ratD" value="12" />
        <button class="ov-btn" id="ratRun">=</button>
      </div>
      <div id="ratOut" style="font-size:12px;font-weight:700"></div>
    </div>
  `, 'RATIO');

  $('ratRun').addEventListener('click', () => {
    const a = Number($('ratA').value), b = Number($('ratB').value), d = Number($('ratD').value);
    const t = $('ratType').value;
    if ((t === 'x' && b === 0) || (t === 'c' && a === 0)) {
      $('ratOut').textContent = 'Math ERROR';
      return;
    }
    const x = t === 'x' ? (a * d) / b : (b * d) / a;
    const ex = toExactDisplay(x);
    $('ratOut').innerHTML = `X = ${ex ? ex.html : formatDecimal(x)} (${formatDecimal(x)})`;
  });
}

// ==================== CALC & SOLVE DIALOGS ====================
function openCalcDialog() {
  if (!state.expr.trim()) return;
  const found = [...new Set((state.expr.match(/\b[A-FxyM]\b/g) || ['x']))];
  showOverlay(`
    <div class="ov-title"><span>CALC: ${escapeHTML(state.expr)}</span></div>
    <div class="ov-form">
      ${found.map(v => `
        <div class="ov-row">
          <label>${v} =</label>
          <input class="ov-input wide" id="cv_${v}" value="${state.vars[v] ?? 0}" />
        </div>`).join('')}
      <div class="ov-row">
        <button class="ov-btn" id="calcGo">Tính (=)</button>
        <button class="ov-btn sec" id="calcCancel">Hủy</button>
      </div>
    </div>
  `, 'CALC_DLG');

  $('calcCancel').addEventListener('click', closeOverlay);
  $('calcGo').addEventListener('click', () => {
    for (const v of found) state.vars[v] = Number($(`cv_${v}`).value) || 0;
    closeOverlay();
    evaluateCurrent();
  });
}

function openSolveDialog() {
  if (!state.expr.trim()) return;
  showOverlay(`
    <div class="ov-title"><span>SOLVE: ${escapeHTML(state.expr)}</span></div>
    <div class="ov-form">
      <div class="ov-row">
        <label>Giá trị ban đầu x₀ =</label>
        <input class="ov-input" id="solveX0" value="${state.vars.x ?? 0}" />
        <button class="ov-btn" id="solveGo">Giải (=)</button>
      </div>
      <div id="solveOut" style="font-size:11.5px;font-weight:700"></div>
    </div>
  `, 'SOLVE_DLG');

  $('solveGo').addEventListener('click', () => {
    try {
      const x0 = Number($('solveX0').value) || 0;
      const res = solveEquation(toEvalExpr(state.expr), x0, {
        angleMode: state.angleMode,
        vars: state.vars,
        ans: state.ans,
        preAns: state.preAns
      });
      state.vars.x = res.x;
      state.lastResult = res.x;
      state.ans = res.x;
      $('solveOut').innerHTML = `x = ${formatDecimal(res.x)}<br><span style="font-size:10px">L − R = ${res.residual.toExponential(2)}</span>`;
    } catch (e) {
      $('solveOut').textContent = e.message;
    }
  });
}

// ==================== EXPRESSION EDITING & EVALUATION ====================
function insertText(str, cursorOffset = 0) {
  if (state.justEvaluated) {
    const startsWithOp = /^[+\-×÷^!%)]/.test(str);
    if (startsWithOp) {
      state.expr = 'Ans';
      state.cursor = 3;
    } else {
      state.expr = '';
      state.cursor = 0;
    }
    state.justEvaluated = false;
  }
  state.expr = state.expr.slice(0, state.cursor) + str + state.expr.slice(state.cursor);
  state.cursor += str.length + cursorOffset;
  renderExpr();
}

function evaluateCurrent(forceApprox = false) {
  const raw = state.expr.trim();
  if (!raw) return;
  try {
    const val = evaluate(toEvalExpr(raw), {
      angleMode: state.angleMode,
      complexMode: state.mode === 'CMPLX',
      vars: state.vars,
      ans: state.ans,
      preAns: state.preAns
    });
    state.preAns = state.ans;
    state.ans = val && val._pair ? (val.r ?? val.x ?? 0) : val;
    state.lastResult = val;
    state.lastResultExact = typeof val === 'number' ? toExactDisplay(val, state.numFmt.digitSep !== false) : null;
    state.showDecimal = forceApprox;
    state.showMixed = false;
    state.showDMS = false;
    state.justEvaluated = true;

    state.history.push({ expr: raw, result: val });
    if (state.history.length > 40) state.history.shift();
    state.historyIdx = state.history.length;
    renderAll();
  } catch (err) {
    renderResult(`<span style="font-size:16px">${escapeHTML(err.message || 'Syntax ERROR')}</span>`, 'Nhấn AC hoặc ◀ ▶ để sửa');
  }
}

function storeToVar(varName) {
  if (state.expr.trim() && !state.justEvaluated) {
    evaluateCurrent();
  }
  const val = state.lastResult instanceof Complex ? state.lastResult.re : Number(state.lastResult) || 0;
  state.vars[varName] = val;
  state.stoMode = false;
  renderStatus();
  renderResult(null, `Ans → ${varName}`);
}

// ==================== KEY DISPATCHER ====================
function vibrate() {
  if (state.haptic && navigator.vibrate) {
    try { navigator.vibrate(10); } catch {}
  }
}

function handleKey(key) {
  vibrate();

  // Power ON
  if (key === 'ON') {
    state.powerOn = true;
    closeOverlay();
    state.shift = false; state.alpha = false; state.stoMode = false;
    state.expr = ''; state.cursor = 0; state.lastResult = 0; state.lastResultExact = null;
    state.justEvaluated = false;
    renderAll();
    return;
  }
  if (!state.powerOn) return;

  // SHIFT / ALPHA / STO modifiers
  if (key === 'SHIFT') {
    state.shift = !state.shift;
    state.alpha = false;
    renderStatus();
    return;
  }
  if (key === 'ALPHA') {
    state.alpha = !state.alpha;
    state.shift = false;
    renderStatus();
    return;
  }

  const isShift = state.shift;
  const isAlpha = state.alpha;
  state.shift = false;
  state.alpha = false;

  // MENU / SETUP / OPTN always accessible via hardware keypad!
  if (key === 'MENU') {
    if (isShift) openSetup();
    else openMenu();
    return;
  }
  if (key === 'OPTN') {
    openOptn();
    return;
  }

  // AC closes overlay or turns OFF with SHIFT
  if (key === 'AC') {
    if (isShift) {
      state.powerOn = false;
      closeOverlay();
      renderStatus();
      return;
    }
    if (state.overlay) {
      if (state.overlay.type === 'BASE' && (state.baseVal !== 0 || ($('baseIn') && $('baseIn').value !== '0'))) {
        state.baseVal = 0;
        openBaseN();
        return;
      }
      closeOverlay();
      if (state.mode !== 'CALC' && state.mode !== 'CMPLX') {
        state.mode = 'CALC';
      }
      renderAll();
      return;
    }
    state.stoMode = false;
    state.showPolar = false;
    state.expr = ''; state.cursor = 0; state.justEvaluated = false;
    state.lastResult = 0; state.lastResultExact = null;
    renderAll();
    return;
  }

  // Quick mode selection & D-pad navigation while MENU overlay is open
  if (state.overlay && state.overlay.type === 'MENU') {
    const modeMap = {
      '1': 'CALC', '2': 'CMPLX', '3': 'BASE', '4': 'MATRIX',
      '5': 'VECTOR', '6': 'STAT', '7': 'DIST', '8': 'SHEET', '9': 'TABLE',
      NEG: 'EQN', DMS: 'INEQ', INV: 'RATIO'
    };
    if (modeMap[key]) { enterMode(modeMap[key]); return; }
    const tiles = [...lcdOverlay.querySelectorAll('.ov-tile')];
    let idx = tiles.findIndex(t => t.classList.contains('selected'));
    if (idx < 0) idx = 0;
    if (key === 'RIGHT') idx = (idx + 1) % tiles.length;
    else if (key === 'LEFT') idx = (idx - 1 + tiles.length) % tiles.length;
    else if (key === 'DOWN') idx = (idx + 4) % tiles.length;
    else if (key === 'UP') idx = (idx - 4 + tiles.length) % tiles.length;
    else if (key === 'EQ') { enterMode(tiles[idx].dataset.mode); return; }
    else return;
    tiles.forEach((t, i) => t.classList.toggle('selected', i === idx));
    return;
  }

  // Handle physical calculator keypad inside ALL other overlays (EQN, DIST, MATRIX, STAT, TABLE, BASE, etc.)
  if (state.overlay) {
    // Special BASE-N hardware keys: x²(DEC), x^□(HEX), log(BIN), ln(OCT), A-F hex digits!
    if (state.overlay.type === 'BASE') {
      const baseSwitch = { SQ: 10, POW: 16, LOGB: 2, LN: 8 };
      if (baseSwitch[key]) {
        const inp = $('baseIn');
        if (inp) {
          const parsed = parseBaseInput(inp.value, state.baseRadix);
          if (!Number.isNaN(parsed)) state.baseVal = parsed;
        }
        state.baseRadix = baseSwitch[key];
        openBaseN();
        return;
      }
      const inp = $('baseIn');
      if (inp) {
        if (key === 'DEL') {
          inp.value = inp.value.length > 1 ? inp.value.slice(0, -1) : '0';
          inp.dispatchEvent(new Event('input'));
          return;
        }
        if (key === 'EQ') {
          $('baseApply')?.click();
          return;
        }
        const hexLetters = { NEG: 'A', DMS: 'B', INV: 'C', SIN: 'D', COS: 'E', TAN: 'F' };
        let ch = null;
        if (/^[0-9]$/.test(key)) ch = key;
        else if (hexLetters[key] && state.baseRadix === 16) ch = hexLetters[key];
        if (ch !== null) {
          const valid = (state.baseRadix === 2 && /[01]/.test(ch))
            || (state.baseRadix === 8 && /[0-7]/.test(ch))
            || (state.baseRadix === 10 && /[0-9]/.test(ch))
            || (state.baseRadix === 16 && /[0-9A-F]/.test(ch));
          if (valid) {
            inp.value = inp.value === '0' ? ch : inp.value + ch;
            inp.dispatchEvent(new Event('input'));
          }
          return;
        }
      }
      return;
    }

    // Numbered list menus (SETUP, OPTN, OPTN_SUB, HYP, EQN, RESET, CONST, CONV, RECALL)
    if (!activeOverlayInput) {
      const items = [...lcdOverlay.querySelectorAll('.ov-item')];
      if (items.length > 0) {
        if (/^[1-9]$/.test(key)) {
          const target = items[Number(key) - 1];
          if (target) { target.click(); return; }
        }
        let idx = items.findIndex(it => it.classList.contains('selected'));
        if (idx < 0) idx = 0;
        if (key === 'DOWN') {
          idx = (idx + 1) % items.length;
          items.forEach((it, i) => it.classList.toggle('selected', i === idx));
          items[idx].scrollIntoView({ block: 'nearest' });
          return;
        }
        if (key === 'UP') {
          idx = (idx - 1 + items.length) % items.length;
          items.forEach((it, i) => it.classList.toggle('selected', i === idx));
          items[idx].scrollIntoView({ block: 'nearest' });
          return;
        }
        if (key === 'EQ') {
          items[idx].click();
          return;
        }
      }
      return;
    }

    // Press '=' to trigger the primary action button inside any mode overlay
    if (key === 'EQ') {
      if (state.overlay.type === 'STAT') {
        const hasY = ($('statY')?.value || '').trim().length > 0;
        (hasY ? $('stat2Btn') : $('stat1Btn'))?.click();
        return;
      }
      const primaryBtn = lcdOverlay.querySelector(
        '#distRun, #simSolve, #polySolve, #ineqSolve, #ratRun, #tblRun, #baseApply, #sheetEval, #calcGo, #solveGo, #stat1Btn, .ov-btn:not(.sec)'
      );
      if (primaryBtn) { primaryBtn.click(); return; }
    }

    // Cycle <select> dropdowns with LEFT/RIGHT in DIST, INEQ, RATIO (no screen click needed!)
    const sel = lcdOverlay.querySelector('select.ov-input');
    if (sel && (key === 'LEFT' || key === 'RIGHT') && ['DIST', 'INEQ', 'RATIO'].includes(state.overlay.type)) {
      const dir = key === 'RIGHT' ? 1 : -1;
      sel.selectedIndex = (sel.selectedIndex + dir + sel.options.length) % sel.options.length;
      sel.dispatchEvent(new Event('change'));
      return;
    }

    // Navigate between input fields with D-pad (4-way for SHEET/EQN/RATIO, UP/DOWN for all forms)
    const inputs = [...lcdOverlay.querySelectorAll('input.ov-input')];
    if (inputs.length > 0 && ['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(key)) {
      const curIdx = Math.max(0, inputs.indexOf(activeOverlayInput));
      let nextIdx = curIdx;
      if (state.overlay.type === 'SHEET') {
        const cols = 3;
        if (key === 'RIGHT') nextIdx = (curIdx + 1) % inputs.length;
        else if (key === 'LEFT') nextIdx = (curIdx - 1 + inputs.length) % inputs.length;
        else if (key === 'DOWN') nextIdx = (curIdx + cols) % inputs.length;
        else if (key === 'UP') nextIdx = (curIdx - cols + inputs.length) % inputs.length;
      } else if (key === 'DOWN' || key === 'RIGHT') {
        nextIdx = (curIdx + 1) % inputs.length;
      } else if (key === 'UP' || key === 'LEFT') {
        nextIdx = (curIdx - 1 + inputs.length) % inputs.length;
      }
      activeOverlayInput = inputs[nextIdx];
      activeOverlayInput.focus();
      activeOverlayInput.select();
      return;
    }

    // Type into the active input using ALL relevant Casio hardware keys!
    if (activeOverlayInput) {
      const inp = activeOverlayInput;
      if (key === 'DEL') {
        inp.value = inp.value.slice(0, -1);
        inp.dispatchEvent(new Event('input'));
        return;
      }
      const alphaMap = { NEG: 'A', DMS: 'B', INV: 'C', SIN: 'D', COS: 'E', TAN: 'F', CALC: '=', INT: ';', EXP: 'e' };
      const shiftMap = { RPAREN: ',', EXP: 'pi', SQRT: 'cbrt(', SQ: '^3', LOGB: '10^(', LN: 'exp(', SIN: 'asin(', COS: 'acos(', TAN: 'atan(' };
      const keyCharMap = {
        '0': '0', '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
        DOT: '.', NEG: '-', SUB: '-', ADD: '+', MUL: '*', DIV: '/',
        LPAREN: '(', RPAREN: ')', VARX: 'x', POW: '^', SQ: '^2',
        SQRT: 'sqrt(', LN: 'ln(', LOGB: 'log(', SIN: 'sin(', COS: 'cos(', TAN: 'tan('
      };
      const ch = (isAlpha && alphaMap[key]) ? alphaMap[key]
        : (isShift && shiftMap[key]) ? shiftMap[key]
        : keyCharMap[key];
      if (ch !== undefined) {
        if (inp.value === '0' && /^[0-9]$/.test(ch)) inp.value = ch;
        else inp.value += ch;
        inp.dispatchEvent(new Event('input'));
        return;
      }
    }
    return;
  }

  // STO target variable capture (keys A..F, x, y, M)
  if (state.stoMode) {
    const varMap = { NEG: 'A', DMS: 'B', INV: 'C', SIN: 'D', COS: 'E', TAN: 'F', RPAREN: 'x', SD: 'y', MPLUS: 'M' };
    if (varMap[key]) {
      storeToVar(varMap[key]);
      return;
    }
    state.stoMode = false;
    renderStatus();
  }

  // D-Pad navigation
  if (key === 'LEFT') {
    if (state.justEvaluated) { state.justEvaluated = false; state.cursor = state.expr.length; }
    else if (state.cursor > 0) state.cursor--;
    renderExpr();
    return;
  }
  if (key === 'RIGHT') {
    if (state.justEvaluated) { state.justEvaluated = false; state.cursor = 0; }
    else if (state.cursor < state.expr.length) state.cursor++;
    renderExpr();
    return;
  }
  if (key === 'UP') {
    const fr = findEnclosingFraction(state.expr, state.cursor);
    if (fr && state.cursor > fr.mid) {
      state.justEvaluated = false;
      state.cursor = fr.mid;
      renderExpr();
      return;
    }
    if (state.history.length > 0) {
      state.historyIdx = Math.max(0, state.historyIdx - 1);
      const item = state.history[state.historyIdx];
      state.expr = item.expr;
      state.cursor = state.expr.length;
      state.lastResult = item.result;
      state.lastResultExact = typeof item.result === 'number' ? toExactDisplay(item.result, state.numFmt.digitSep !== false) : null;
      state.justEvaluated = true;
      renderAll();
    }
    return;
  }
  if (key === 'DOWN') {
    const fr = findEnclosingFraction(state.expr, state.cursor);
    if (fr && state.cursor <= fr.mid) {
      state.justEvaluated = false;
      state.cursor = fr.close;
      renderExpr();
      return;
    }
    if (state.history.length > 0 && state.historyIdx < state.history.length - 1) {
      state.historyIdx++;
      const item = state.history[state.historyIdx];
      state.expr = item.expr;
      state.cursor = state.expr.length;
      state.lastResult = item.result;
      state.lastResultExact = typeof item.result === 'number' ? toExactDisplay(item.result, state.numFmt.digitSep !== false) : null;
      state.justEvaluated = true;
      renderAll();
    }
    return;
  }

  // OPTN / CALC / SOLVE
  if (key === 'OPTN') { openOptn(); return; }
  if (key === 'CALC') {
    if (isShift) { openSolveDialog(); return; }
    if (isAlpha) { insertText('='); return; }
    openCalcDialog();
    return;
  }

  // Calculus & Variable x
  if (key === 'INT') {
    if (isShift) insertText('deriv(,)', -2);
    else insertText('int(,,)', -3);
    return;
  }
  if (key === 'VARX') {
    if (isShift) insertText('sum(,,)', -3);
    else insertText('x');
    return;
  }

  // Scientific row 1
  if (key === 'FRAC') {
    if (state.justEvaluated) {
      state.expr = '';
      state.cursor = 0;
      state.justEvaluated = false;
    }
    if (isShift) {
      // Mixed fraction: whole + fraction
      insertText(`+${F_OPEN}${F_MID}${F_CLOSE}`, -2);
      return;
    }
    // Like real Casio fx-580VN X: if digits/variable immediately precede cursor, pull them into numerator!
    const before = state.expr.slice(0, state.cursor);
    const m = before.match(/([0-9.]+|[A-FxyMπe])$/);
    if (m) {
      const numText = m[1];
      const startPos = state.cursor - numText.length;
      state.expr = state.expr.slice(0, startPos) + F_OPEN + numText + F_MID + F_CLOSE + state.expr.slice(state.cursor);
      state.cursor = startPos + 1 + numText.length + 1; // inside denominator
    } else {
      state.expr = before + F_OPEN + F_MID + F_CLOSE + state.expr.slice(state.cursor);
      state.cursor = before.length + 1; // inside numerator
    }
    renderExpr();
    return;
  }
  if (key === 'SQRT') { insertText(isShift ? 'cbrt(' : '√('); return; }
  if (key === 'SQ') { insertText(isShift ? '³' : '²'); return; }
  if (key === 'POW') { insertText(isShift ? 'nthrt(,)' : '^(', isShift ? -2 : 0); return; }
  if (key === 'LOGB') { insertText(isShift ? '10^(' : 'logb(,)', isShift ? 0 : -2); return; }
  if (key === 'LN') { insertText(isShift ? 'exp(' : 'ln('); return; }

  // Scientific row 2 (with ALPHA A–F)
  if (key === 'NEG') {
    if (isAlpha) insertText('A');
    else if (isShift) insertText('∠');
    else insertText('−');
    return;
  }
  if (key === 'DMS') {
    if (isAlpha) { insertText('B'); return; }
    if (isShift) {
      // Prime Factorization (FACT)
      if (typeof state.lastResult === 'number') {
        try {
          const pf = primeFactorize(state.lastResult);
          renderResult(pf.replace(/\^(\d+)/g, '<sup>$1</sup>'), 'FACT');
        } catch (e) { renderResult(e.message); }
      }
      return;
    }
    if (state.justEvaluated && typeof state.lastResult === 'number') {
      state.showDMS = !state.showDMS;
      renderResult();
    } else {
      insertText('°');
    }
    return;
  }
  if (key === 'INV') {
    if (isAlpha) insertText('C');
    else if (isShift) insertText('!');
    else insertText('⁻¹');
    return;
  }
  if (key === 'SIN') {
    if (isAlpha) insertText('D');
    else insertText(isShift ? 'asin(' : 'sin(');
    return;
  }
  if (key === 'COS') {
    if (isAlpha) insertText('E');
    else insertText(isShift ? 'acos(' : 'cos(');
    return;
  }
  if (key === 'TAN') {
    if (isAlpha) insertText('F');
    else insertText(isShift ? 'atan(' : 'tan(');
    return;
  }

  // Scientific row 3
  if (key === 'STO') {
    if (isShift) { openRecallMenu(); return; }
    if (isAlpha) { insertText('log('); return; }
    state.stoMode = true;
    renderStatus();
    return;
  }
  if (key === 'ENG') {
    if (isShift) { insertText('abs('); return; }
    if (isAlpha) { insertText('i'); return; }
    if (typeof state.lastResult === 'number' && state.lastResult !== 0) {
      const exp = Math.floor(Math.log10(Math.abs(state.lastResult)) / 3) * 3;
      const mant = state.lastResult / Math.pow(10, exp);
      renderResult(`${formatDecimal(mant)}×10<sup>${exp}</sup>`, 'ENG');
    }
    return;
  }
  if (key === 'LPAREN') { insertText(isShift ? '%' : '('); return; }
  if (key === 'RPAREN') {
    if (isAlpha) insertText('x');
    else insertText(isShift ? ',' : ')');
    return;
  }
  if (key === 'SD') {
    if (isAlpha) { insertText('y'); return; }
    if (isShift) {
      state.showMixed = !state.showMixed;
      state.showDecimal = false;
      renderResult();
      return;
    }
    if (state.lastResult instanceof Complex) {
      state.showPolar = !state.showPolar;
    } else {
      state.showDecimal = !state.showDecimal;
      state.showDMS = false;
    }
    renderResult();
    return;
  }
  if (key === 'MPLUS') {
    if (isAlpha) { insertText('M'); return; }
    if (state.expr.trim() && !state.justEvaluated) evaluateCurrent();
    const v = state.lastResult instanceof Complex ? state.lastResult.re : Number(state.lastResult) || 0;
    state.vars.M += isShift ? -v : v;
    renderStatus();
    renderResult(null, isShift ? 'M−' : 'M+');
    return;
  }

  // DEL
  if (key === 'DEL') {
    if (state.justEvaluated) { state.justEvaluated = false; }
    if (state.cursor > 0) {
      const ch = state.expr[state.cursor - 1];
      if (ch === F_OPEN || ch === F_MID || ch === F_CLOSE) {
        // Unwrap enclosing fraction cleanly so brackets never break
        const probe = ch === F_CLOSE ? state.cursor - 1 : state.cursor;
        const fr = findEnclosingFraction(state.expr, probe);
        if (fr) {
          const num = state.expr.slice(fr.open + 1, fr.mid);
          const den = state.expr.slice(fr.mid + 1, fr.close);
          state.expr = state.expr.slice(0, fr.open) + num + den + state.expr.slice(fr.close + 1);
          state.cursor = fr.open + num.length;
          renderExpr();
          return;
        }
      }
      state.expr = state.expr.slice(0, state.cursor - 1) + state.expr.slice(state.cursor);
      state.cursor--;
      renderExpr();
    }
    return;
  }

  // Digits & SHIFT shortcuts on numpad
  if (/^[0-9]$/.test(key)) {
    if (isShift) {
      if (key === '7') { openConstMenu(); return; }
      if (key === '8') { openConvMenu(); return; }
      if (key === '9') { openResetMenu(); return; }
      if (key === '4') { insertText('gcd(,)', -2); return; }
      if (key === '5') { insertText('lcm(,)', -2); return; }
      if (key === '6') { openHypMenu(); return; }
      if (key === '0') { insertText('rnd('); return; }
    }
    insertText(key);
    return;
  }

  if (key === 'DOT') {
    if (isShift) insertText('ran');
    else if (isAlpha) insertText('ranint(,)', -2);
    else insertText('.');
    return;
  }
  if (key === 'EXP') {
    if (isShift) insertText('π');
    else if (isAlpha) insertText('e');
    else insertText('×10^(');
    return;
  }
  if (key === 'ANS') {
    insertText(isShift ? 'PreAns' : 'Ans');
    return;
  }
  if (key === 'MUL') { insertText(isShift ? 'P' : '×'); return; }
  if (key === 'DIV') { insertText(isShift ? 'C' : '÷'); return; }
  if (key === 'ADD') { insertText(isShift ? 'pol(,)' : '+', isShift ? -2 : 0); return; }
  if (key === 'SUB') { insertText(isShift ? 'rec(,)' : '−', isShift ? -2 : 0); return; }
  if (key === 'EQ') { evaluateCurrent(isShift); return; }
}

// ==================== EVENT LISTENERS ====================
document.querySelectorAll('[data-key]').forEach(btn => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    btn.classList.add('pressed');
    handleKey(btn.dataset.key);
  });
  const clear = () => btn.classList.remove('pressed');
  btn.addEventListener('pointerup', clear);
  btn.addEventListener('pointerleave', clear);
  btn.addEventListener('pointercancel', clear);
});

// Physical keyboard support (for desktop / bluetooth keyboards)
window.addEventListener('keydown', (e) => {
  if (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
    if (e.key === 'Escape') closeOverlay();
    return;
  }
  const map = {
    '0': '0', '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
    '.': 'DOT', '+': 'ADD', '-': 'SUB', '*': 'MUL', '/': 'DIV',
    '(': 'LPAREN', ')': 'RPAREN', 'Enter': 'EQ', '=': 'EQ',
    'Backspace': 'DEL', 'Escape': 'AC', 'Delete': 'AC',
    'ArrowLeft': 'LEFT', 'ArrowRight': 'RIGHT', 'ArrowUp': 'UP', 'ArrowDown': 'DOWN',
    'x': 'VARX', 'm': 'MENU', '^': 'POW'
  };
  if (map[e.key]) {
    e.preventDefault();
    handleKey(map[e.key]);
  }
});

// Register PWA Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Initial render
renderAll();

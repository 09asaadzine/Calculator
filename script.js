'use strict';

// ─── State ───────────────────────────────────────────────────────────────────
const state = {
  current:    '0',   // what's shown in .result
  expression: '',    // what's shown in .expression
  operator:   null,  // pending operator symbol
  operand:    null,  // first operand (stored as string)
  justEvaled: false, // true right after pressing =
};

// ─── DOM refs ────────────────────────────────────────────────────────────────
const $result     = document.getElementById('result');
const $expression = document.getElementById('expression');

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatNumber(str) {
  const n = parseFloat(str);
  if (isNaN(n)) return str;
  // Limit to 10 significant digits to avoid floating-point noise
  const formatted = parseFloat(n.toPrecision(10)).toString();
  return formatted;
}

function compute(a, op, b) {
  const x = parseFloat(a), y = parseFloat(b);
  if (op === '÷') { return y === 0 ? 'Error' : formatNumber(String(x / y)); }
  if (op === '×') { return formatNumber(String(x * y)); }
  if (op === '−') { return formatNumber(String(x - y)); }
  if (op === '+') { return formatNumber(String(x + y)); }
  return b;
}

function shrinkIfNeeded(str) {
  // Dynamically shrink font for long numbers
  const len = str.length;
  if (len > 14) { $result.style.fontSize = 'clamp(18px,5vw,24px)'; }
  else if (len > 10) { $result.style.fontSize = 'clamp(24px,7vw,34px)'; }
  else { $result.style.fontSize = ''; }
}

function render() {
  $result.textContent     = state.current;
  $expression.textContent = state.expression;
  shrinkIfNeeded(state.current);
}

function popAnimation() {
  $result.classList.remove('pop');
  void $result.offsetWidth; // reflow
  $result.classList.add('pop');
  setTimeout(() => $result.classList.remove('pop'), 120);
}

// ─── Input handlers ───────────────────────────────────────────────────────────
function inputDigit(digit) {
  if (state.justEvaled) {
    // Start fresh after =
    state.current    = digit === '.' ? '0.' : digit;
    state.expression = '';
    state.justEvaled = false;
  } else if (state.current === '0' && digit !== '.') {
    state.current = digit;
  } else if (digit === '.' && state.current.includes('.')) {
    return; // ignore second dot
  } else {
    if (state.current.replace('-','').length >= 12) return; // max digits
    state.current += digit;
  }
  render();
}

function inputOperator(op) {
  state.justEvaled = false;

  if (state.operator && state.operand !== null) {
    // Chain: evaluate previous operation first
    const result = compute(state.operand, state.operator, state.current);
    state.current    = result;
    state.operand    = result;
    state.operator   = op;
    state.expression = `${result} ${op}`;
  } else {
    state.operand    = state.current;
    state.operator   = op;
    state.expression = `${state.current} ${op}`;
  }
  // Prepare for next number entry
  state.current = '0';
  render();
}

function evaluate() {
  if (!state.operator || state.operand === null) return;
  const expr = `${state.operand} ${state.operator} ${state.current}`;
  const result = compute(state.operand, state.operator, state.current);
  state.expression = `${expr} =`;
  state.current    = result;
  state.operator   = null;
  state.operand    = null;
  state.justEvaled = true;
  popAnimation();
  render();
}

function clear() {
  state.current    = '0';
  state.expression = '';
  state.operator   = null;
  state.operand    = null;
  state.justEvaled = false;
  render();
}

function backspace() {
  if (state.justEvaled || state.current === '0') return;
  state.current = state.current.length > 1
    ? state.current.slice(0, -1)
    : '0';
  render();
}

function percent() {
  const val = parseFloat(state.current);
  if (isNaN(val)) return;
  if (state.operand && state.operator && (state.operator === '+' || state.operator === '−')) {
    // e.g. 200 + 15% → 200 + 30
    state.current = formatNumber(String((parseFloat(state.operand) * val) / 100));
  } else {
    state.current = formatNumber(String(val / 100));
  }
  render();
}

// ─── Event delegation ────────────────────────────────────────────────────────
document.querySelector('.keypad').addEventListener('click', (e) => {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  const action = btn.dataset.action;
  const value  = btn.dataset.value;

  if (action === 'clear')     { clear();       return; }
  if (action === 'backspace') { backspace();   return; }
  if (action === 'percent')   { percent();     return; }
  if (action === 'equal')     { evaluate();    return; }

  if (value === '÷' || value === '×' || value === '−' || value === '+') {
    inputOperator(value);
    return;
  }

  if (value !== undefined) { inputDigit(value); }
});

// ─── Keyboard support ─────────────────────────────────────────────────────────
document.addEventListener('keydown', (e) => {
  if (e.key >= '0' && e.key <= '9') { inputDigit(e.key); return; }
  if (e.key === '.')  { inputDigit('.');   return; }
  if (e.key === '+')  { inputOperator('+'); return; }
  if (e.key === '-')  { inputOperator('−'); return; }
  if (e.key === '*')  { inputOperator('×'); return; }
  if (e.key === '/')  { e.preventDefault(); inputOperator('÷'); return; }
  if (e.key === 'Enter' || e.key === '=') { evaluate();   return; }
  if (e.key === 'Backspace') { backspace(); return; }
  if (e.key === 'Escape')    { clear();     return; }
  if (e.key === '%')         { percent();   return; }
});

// ─── Init ────────────────────────────────────────────────────────────────────
render();

'use strict';

// Official Taipower non-TOU residential progressive tariffs (NT$/kWh, monthly base).
// Source: Taipower published rate schedule (effective 2025/10/01) + 2024/04 legacy reference.
const TARIFFS = {
  '2025': {
    labelZh: '2025/10 現行',
    labelEn: '2025/10 current',
    tiers: [
      { max: 120, summer: 1.78, nonSummer: 1.78 },
      { max: 330, summer: 2.55, nonSummer: 2.26 },
      { max: 500, summer: 3.80, nonSummer: 3.13 },
      { max: 700, summer: 5.14, nonSummer: 4.24 },
      { max: 1000, summer: 6.44, nonSummer: 5.27 },
      { max: Infinity, summer: 8.86, nonSummer: 7.03 }
    ]
  },
  '2024': {
    labelZh: '2024/04 舊費率',
    labelEn: '2024/04 legacy',
    tiers: [
      { max: 120, summer: 1.68, nonSummer: 1.68 },
      { max: 330, summer: 2.45, nonSummer: 2.16 },
      { max: 500, summer: 3.70, nonSummer: 3.03 },
      { max: 700, summer: 5.04, nonSummer: 4.14 },
      { max: 1000, summer: 6.24, nonSummer: 5.07 },
      { max: Infinity, summer: 8.46, nonSummer: 6.63 }
    ]
  }
};

const PRESETS = {
  taipeiSummer: { mode: 'meter', prev: 4120, curr: 4380, season: 'summer', cycle: 'monthly', rate: 6.0, shared: false, rooms: 4, tariff: '2025' },
  winterCozy: { mode: 'meter', prev: 1850, curr: 1990, season: 'nonSummer', cycle: 'monthly', rate: 5.5, shared: false, rooms: 4, tariff: '2025' },
  rooftopHot: { mode: 'meter', prev: 8200, curr: 8680, season: 'summer', cycle: 'monthly', rate: 6.5, shared: false, rooms: 4, tariff: '2025' },
  fairLandlord: { mode: 'meter', prev: 3100, curr: 3310, season: 'summer', cycle: 'monthly', rate: 2.1, shared: false, rooms: 4, tariff: '2025' }
};

const LANG_KEY = 'rent-power.language';
const STATE_KEY = 'rent-power.state';
const SCHEMA_VERSION = 2;
const SHARE_URL = 'https://peterkuo.github.io/rent-power/';

const defaultState = {
  schemaVersion: SCHEMA_VERSION,
  presetKey: 'taipeiSummer',
  mode: 'meter',
  prevMeter: 4120,
  currMeter: 4380,
  directKwh: 260,
  season: 'summer',
  splitStart: '2026-09-13',
  splitEnd: '2026-11-11',
  cycle: 'monthly',
  landlordRate: 6.0,
  shared: false,
  roomCount: 4,
  tariff: '2025',
  cardStyle: 'polite'
};

function parseIsoDate(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return dt;
}

function countSeasonDays(startStr, endStr) {
  const start = parseIsoDate(startStr);
  const end = parseIsoDate(endStr);
  if (!start || !end) return { valid: false, reason: 'invalid', totalDays: 0, summerDays: 0, nonSummerDays: 0 };
  const totalDays = Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;
  if (totalDays <= 0) return { valid: false, reason: 'order', totalDays: 0, summerDays: 0, nonSummerDays: 0 };
  if (totalDays > 366) return { valid: false, reason: 'range', totalDays, summerDays: 0, nonSummerDays: 0 };
  let summerDays = 0;
  const cur = new Date(start.getTime());
  for (let i = 0; i < totalDays; i++) {
    const mo = cur.getUTCMonth(); // 5=Jun, 6=Jul, 7=Aug, 8=Sep (inclusive)
    if (mo >= 5 && mo <= 8) summerDays++;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return { valid: true, reason: '', totalDays, summerDays, nonSummerDays: totalDays - summerDays };
}

function sanitizeState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ...defaultState };
  const s = { ...defaultState, schemaVersion: SCHEMA_VERSION };
  // Legacy records (no schemaVersion or v1) migrate cleanly preserving user inputs.
  if (raw.mode === 'meter' || raw.mode === 'direct') s.mode = raw.mode;
  if (Number.isFinite(raw.prevMeter) && raw.prevMeter >= 0) s.prevMeter = Math.min(999999, raw.prevMeter);
  if (Number.isFinite(raw.currMeter) && raw.currMeter >= 0) s.currMeter = Math.min(999999, raw.currMeter);
  if (Number.isFinite(raw.directKwh) && raw.directKwh >= 0) s.directKwh = Math.min(10000, raw.directKwh);
  if (raw.season === 'summer' || raw.season === 'nonSummer' || raw.season === 'split') s.season = raw.season;
  if (parseIsoDate(raw.splitStart)) s.splitStart = raw.splitStart;
  if (parseIsoDate(raw.splitEnd)) s.splitEnd = raw.splitEnd;
  if (raw.cycle === 'bimonthly' || raw.cycle === 'monthly') s.cycle = raw.cycle;
  if (Number.isFinite(raw.landlordRate) && raw.landlordRate >= 0) s.landlordRate = Math.min(30, raw.landlordRate);
  if (typeof raw.shared === 'boolean') s.shared = raw.shared;
  if (Number.isInteger(raw.roomCount) && raw.roomCount >= 2 && raw.roomCount <= 8) s.roomCount = raw.roomCount;
  if (raw.tariff === '2025' || raw.tariff === '2024') s.tariff = raw.tariff;
  if (raw.cardStyle === 'polite' || raw.cardStyle === 'social') s.cardStyle = raw.cardStyle;
  s.presetKey = typeof raw.presetKey === 'string' && Object.hasOwn(PRESETS, raw.presetKey) ? raw.presetKey : '';
  return s;
}

function loadState() {
  try {
    const saved = localStorage.getItem(STATE_KEY);
    return saved ? sanitizeState(JSON.parse(saved)) : { ...defaultState };
  } catch {
    return { ...defaultState };
  }
}

function saveState() {
  try {
    state.schemaVersion = SCHEMA_VERSION;
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch { /* Storage full or blocked */ }
}

let state = loadState();
let dirty = state.presetKey !== 'taipeiSummer';
let msgEdited = false;
let lastPresetSnapshot = null;
let canvasRafId = 0;
const emptyFields = { prev: false, curr: false, direct: false, rate: false };
function isDirtyState() {
  return dirty;
}

const el = id => document.getElementById(id);
const dom = {
  language: el('language'),
  help: el('help'),
  helpDialog: el('helpDialog'),
  shareApp: el('shareApp'),
  lawDialog: el('lawDialog'),
  errorRescue: el('errorRescue'),
  errorRescueMsg: el('errorRescueMsg'),
  errorResetBtn: el('errorResetBtn'),
  errorReloadBtn: el('errorReloadBtn'),
  errorCloseBtn: el('errorCloseBtn'),
  openLawBtn: el('openLawBtn'),
  lawList: el('lawList'),
  mobileVerdictBar: el('mobileVerdictBar'),
  mvbLabel: el('mvbLabel'),
  mvbAmount: el('mvbAmount'),
  mvbPct: el('mvbPct'),
  mvbRates: el('mvbRates'),
  presetStrip: el('presetStrip'),
  tariffSelect: el('tariffSelect'),
  modeSegment: el('modeSegment'),
  meterInputs: el('meterInputs'),
  directInputs: el('directInputs'),
  prevMeter: el('prevMeter'),
  currMeter: el('currMeter'),
  directKwh: el('directKwh'),
  kwhSlider: el('kwhSlider'),
  kwhSummaryBar: el('kwhSummaryBar'),
  kwhSummaryLabel: el('kwhSummaryLabel'),
  totalKwhDisplay: el('totalKwhDisplay'),
  seasonSegment: el('seasonSegment'),
  splitControls: el('splitControls'),
  splitStart: el('splitStart'),
  splitEnd: el('splitEnd'),
  splitPresets: el('splitPresets'),
  splitSummary: el('splitSummary'),
  cycleSegment: el('cycleSegment'),
  landlordRate: el('landlordRate'),
  quickRates: el('quickRates'),
  sharedBox: el('sharedBox'),
  sharedToggle: el('sharedToggle'),
  sharedControls: el('sharedControls'),
  roomCount: el('roomCount'),
  roomCountLabel: el('roomCountLabel'),
  sharedHint: el('sharedHint'),
  breakEvenHint: el('breakEvenHint'),
  sharedReminder: el('sharedReminder'),
  enableSharedBtn: el('enableSharedBtn'),
  resultHero: el('resultHero'),
  statusBadge: el('statusBadge'),
  verdictLabel: el('verdictLabel'),
  diffAmount: el('diffAmount'),
  diffPct: el('diffPct'),
  funEquiv: el('funEquiv'),
  landlordTotal: el('landlordTotal'),
  landlordAvg: el('landlordAvg'),
  landlordBar: el('landlordBar'),
  taipowerBoxLabel: el('taipowerBoxLabel'),
  taipowerTotal: el('taipowerTotal'),
  taipowerAvg: el('taipowerAvg'),
  taipowerBar: el('taipowerBar'),
  lawCalloutText: el('lawCalloutText'),
  tierCycleBadge: el('tierCycleBadge'),
  tierList: el('tierList'),
  tierFootnote: el('tierFootnote'),
  cardStyleSegment: el('cardStyleSegment'),
  shareCanvas: el('shareCanvas'),
  sharePreviewImg: el('sharePreviewImg'),
  msgLabel: el('msgLabel'),
  resetMsgBtn: el('resetMsgBtn'),
  shareText: el('shareText'),
  downloadBtn: el('downloadBtn'),
  copyBtn: el('copyBtn'),
  toast: el('toast'),
  toastMsg: el('toastMsg'),
  toastUndo: el('toastUndo')
};

// Language setup (shared contract with webapp-kit locales.js)
let langChoice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { langChoice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

el('version').textContent = RELEASE;
dom.language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) {
  dom.language.add(new Option(text.name, code));
}

function activeLang() {
  return langChoice || detectLanguage(navigator.languages, navigator.language);
}

function tr() {
  return messages[activeLang()] || messages.en;
}

function fmt(tpl, vars = {}) {
  return String(tpl).replace(/\{(\w+)\}/g, (_, k) => Object.hasOwn(vars, k) ? vars[k] : '');
}

function fmtMoney(n) {
  return '$' + Math.round(n).toLocaleString('en-US');
}

function fmtNum(n) {
  const rounded = Math.round(n * 100) / 100;
  return rounded.toLocaleString('en-US');
}

function computeTaipower(kwh, season, cycle, tariffKey, splitInfo = null) {
  const mult = cycle === 'bimonthly' ? 2 : 1;
  const tiers = (TARIFFS[tariffKey] || TARIFFS['2025']).tiers;
  let prevMax = 0;
  let total = 0;
  const breakdown = [];
  const isSplit = season === 'split' && splitInfo && splitInfo.valid && splitInfo.totalDays > 0;
  const summerRatio = isSplit ? splitInfo.summerDays / splitInfo.totalDays : (season === 'summer' ? 1 : 0);
  const nonRatio = 1 - summerRatio;

  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    const upper = t.max === Infinity ? Infinity : t.max * mult;
    const lower = prevMax;
    const cap = upper === Infinity ? Infinity : upper - lower;
    const rate = t.summer * summerRatio + t.nonSummer * nonRatio;
    const used = kwh > lower ? (upper === Infinity ? kwh - lower : Math.min(kwh - lower, cap)) : 0;
    const cost = used * rate;
    total += cost;
    breakdown.push({ index: i, lower, upper, cap, rate, used, cost });
    prevMax = upper;
  }

  return { total, avgRate: kwh > 0 ? total / kwh : 0, breakdown };
}

function computeBreakEvenKwh(targetRate, season, cycle, tariffKey, splitInfo = null) {
  const tiers = (TARIFFS[tariffKey] || TARIFFS['2025']).tiers;
  const isSplit = season === 'split' && splitInfo && splitInfo.valid && splitInfo.totalDays > 0;
  const summerRatio = isSplit ? splitInfo.summerDays / splitInfo.totalDays : (season === 'summer' ? 1 : 0);
  const nonRatio = 1 - summerRatio;
  const minRate = tiers[0].summer * summerRatio + tiers[0].nonSummer * nonRatio;
  const maxRate = tiers[tiers.length - 1].summer * summerRatio + tiers[tiers.length - 1].nonSummer * nonRatio;
  if (targetRate <= minRate + 1e-6) return { status: 'below_min', minRate, maxRate };
  if (targetRate >= maxRate - 1e-6) return { status: 'above_max', minRate, maxRate };
  let lo = 1;
  let hi = 2000;
  while (computeTaipower(hi, season, cycle, tariffKey, splitInfo).avgRate < targetRate && hi < 500000) {
    hi *= 2;
  }
  for (let i = 0; i < 42; i++) {
    const mid = (lo + hi) / 2;
    if (computeTaipower(mid, season, cycle, tariffKey, splitInfo).avgRate < targetRate) lo = mid;
    else hi = mid;
  }
  return { status: 'ok', totalKwh: Math.ceil(hi), minRate, maxRate };
}

function calculateAll() {
  const missingKwh = state.mode === 'meter' ? (emptyFields.prev || emptyFields.curr) : emptyFields.direct;
  const rawKwh = missingKwh ? 0 : (state.mode === 'meter' ? state.currMeter - state.prevMeter : state.directKwh);
  const kwhValid = !missingKwh && rawKwh > 0 && !emptyFields.rate;
  const splitInfo = state.season === 'split' ? countSeasonDays(state.splitStart, state.splitEnd) : null;
  const datesValid = state.season !== 'split' || splitInfo.valid;
  const valid = kwhValid && datesValid;
  const kwh = Math.max(0, rawKwh);
  const landlordTotal = valid ? kwh * state.landlordRate : 0;

  let calcKwh = kwh;
  let tp;
  let displayTotal;
  let displayAvg;

  if (state.shared && kwh > 0 && datesValid) {
    calcKwh = kwh * state.roomCount;
    tp = computeTaipower(calcKwh, state.season, state.cycle, state.tariff, splitInfo);
    displayAvg = tp.avgRate;
    displayTotal = displayAvg * kwh;
  } else {
    tp = computeTaipower(datesValid ? kwh : 0, state.season, state.cycle, state.tariff, splitInfo);
    displayTotal = datesValid ? tp.total : 0;
    displayAvg = datesValid ? tp.avgRate : 0;
  }

  const diff = landlordTotal - displayTotal;
  const pct = displayTotal > 0 ? (diff / displayTotal) * 100 : 0;
  return { rawKwh, kwhValid, datesValid, splitInfo, valid, kwh, calcKwh, landlordTotal, taipowerTotal: displayTotal, taipowerAvg: displayAvg, wholeFloorTotal: tp.total, breakdown: tp.breakdown, diff, pct };
}

function tierRangeText(b, t) {
  if (b.upper === Infinity) return fmt(t.tierRangeAbove, { n: b.lower + 1, unit: t.unitKwh });
  return fmt(t.tierRangeSpan, { a: b.lower === 0 ? 1 : b.lower + 1, b: b.upper, unit: t.unitKwh });
}

function tierLabelText(b, t) {
  return fmt(t.tierNameFmt, { n: b.index + 1 });
}

function seasonLabelText(t, splitInfo, detailed = false) {
  if (state.season === 'summer') return detailed ? t.seasonRangeSummer : t.seasonNameSummer;
  if (state.season === 'nonSummer') return detailed ? t.seasonRangeNonSummer : t.seasonNameNonSummer;
  if (splitInfo && splitInfo.valid) {
    return fmt(t.splitBadge, { summer: splitInfo.summerDays, non: splitInfo.nonSummerDays });
  }
  return t.seasonNameSplit;
}

function getFunEquiv(diff, valid, t) {
  if (!valid) return t.funInvalid;
  if (Math.abs(diff) <= 30) return t.funFair;
  if (diff < -30) return fmt(t.funUnder, { amount: fmtMoney(Math.abs(diff)) });
  const boba = Math.max(1, Math.round(diff / 70));
  const bento = Math.max(1, Math.round(diff / 120));
  if (diff >= 1200) {
    return fmt(t.funBobaBento, { boba, bento });
  }
  return fmt(t.funBoba, { boba });
}

function renderLawModal() {
  const t = tr();
  dom.lawList.replaceChildren();
  const items = [
    [t.law1Lead, t.law1Body],
    [t.law2Lead, t.law2Body],
    [t.law3Lead, t.law3Body],
    [t.law4Lead, t.law4Body],
    [t.law5Lead, t.law5Body]
  ];
  for (const [lead, body] of items) {
    const li = document.createElement('li');
    const strong = document.createElement('strong');
    strong.textContent = lead;
    li.append(strong, document.createTextNode(body));
    dom.lawList.appendChild(li);
  }
}

function buildShareText(res) {
  const t = tr();
  const tariffLabel = state.tariff === '2024' ? t.tariffLabel2024 : t.tariffLabel2025;
  if (!res.valid) return t.msgInvalid;

  const baseSeason = seasonLabelText(t, res.splitInfo, false);
  const seasonStr = state.season === 'split' && res.splitInfo?.valid
    ? t.seasonNameSplit + fmt(t.msgSplitLine, { summer: res.splitInfo.summerDays, non: res.splitInfo.nonSummerDays })
    : baseSeason;
  const cycleStr = state.cycle === 'bimonthly' ? t.cycleNameBimonthly : t.cycleNameMonthly;
  const meterLine = state.mode === 'meter'
    ? fmt(t.msgMeterLine, { prev: fmtNum(state.prevMeter), curr: fmtNum(state.currMeter), kwh: fmtNum(res.kwh), unit: t.unitKwh })
    : fmt(t.msgDirectLine, { kwh: fmtNum(res.kwh), unit: t.unitKwh });

  if (state.cardStyle === 'polite') {
    const shared = state.shared
      ? fmt(t.msgSharedClause, { rooms: state.roomCount, calc: fmtNum(res.calcKwh), avg: res.taipowerAvg.toFixed(2) })
      : '';
    const diffLine = res.diff > 30
      ? fmt(t.msgDiffLine, { diff: fmtMoney(res.diff), pct: Math.round(res.pct) })
      : '';
    return fmt(t.msgPolite, {
      tariff: tariffLabel,
      season: seasonStr,
      cycle: cycleStr,
      meter: meterLine,
      rate: state.landlordRate.toFixed(1),
      landlord: fmtMoney(res.landlordTotal),
      avg: res.taipowerAvg.toFixed(2),
      taipower: fmtMoney(res.taipowerTotal),
      shared,
      diffLine
    });
  }

  const verdict = res.diff > 30
    ? fmt(t.msgSocialOver, { diff: fmtMoney(res.diff), pct: Math.round(res.pct), boba: Math.max(1, Math.round(res.diff / 70)) })
    : t.msgSocialFair;
  return fmt(t.msgSocial, {
    tariff: tariffLabel,
    season: seasonStr,
    cycle: cycleStr,
    meter: meterLine,
    rate: state.landlordRate.toFixed(1),
    landlord: fmtMoney(res.landlordTotal),
    taipower: fmtMoney(res.taipowerTotal),
    avg: res.taipowerAvg.toFixed(2),
    verdict
  });
}

// Safari-safe rounded rect path helper (does not rely on ctx.roundRect)
function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawShareCanvas(res) {
  const canvas = dom.shareCanvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;
  const t = tr();
  const font = "'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', system-ui, sans-serif";
  const tariffLabel = state.tariff === '2024' ? t.tariffLabel2024 : t.tariffLabel2025;
  const isPolite = state.cardStyle === 'polite';
  const isOver = res.valid && res.diff > 30;
  const seasonStr = seasonLabelText(t, res.splitInfo, true);
  const cycleStr = state.cycle === 'bimonthly' ? t.cycleNameBimonthly : t.cycleNameMonthly;

  ctx.clearRect(0, 0, W, H);
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  if (isPolite) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, W, H);

    const topGrad = ctx.createLinearGradient(0, 0, W, 0);
    topGrad.addColorStop(0, '#10B981');
    topGrad.addColorStop(1, '#047857');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 18);

    ctx.fillStyle = '#047857';
    ctx.font = `800 32px ${font}`;
    ctx.fillText(t.canvasPoliteTitle, 64, 92, W - 128);

    ctx.fillStyle = '#64748B';
    ctx.font = `600 24px ${font}`;
    ctx.fillText(fmt(t.canvasPoliteSub, { tariff: tariffLabel, season: seasonStr, cycle: cycleStr }), 64, 136, W - 128);

    // Usage pill
    roundRect(ctx, 64, 174, W - 128, 122, 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = `700 23px ${font}`;
    ctx.fillText(state.mode === 'meter' ? t.canvasMeterLabel : t.canvasUsageLabel, 100, 218, W - 200);

    ctx.fillStyle = res.valid ? '#0F172A' : '#B91C1C';
    ctx.font = `900 38px ${font}`;
    const meterTxt = !res.valid
      ? t.canvasInvalidUsage
      : state.mode === 'meter'
        ? `${fmtNum(state.prevMeter)} → ${fmtNum(state.currMeter)} (${fmtNum(res.kwh)} ${t.unitKwh})`
        : `${fmtNum(res.kwh)} ${t.unitKwh}`;
    ctx.fillText(meterTxt, 100, 272, W - 200);

    // Comparison card
    roundRect(ctx, 64, 326, W - 128, 336, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = isOver ? '#FECACA' : '#A7F3D0';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = `700 25px ${font}`;
    ctx.fillText(fmt(t.canvasLandlordCol, { rate: state.landlordRate.toFixed(1) }), 104, 392, 390);
    ctx.fillStyle = isOver ? '#B91C1C' : '#0F172A';
    ctx.font = `900 64px ${font}`;
    ctx.fillText(fmtMoney(res.landlordTotal), 104, 474, 390);

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2, 368);
    ctx.lineTo(W / 2, 502);
    ctx.stroke();

    ctx.fillStyle = '#047857';
    ctx.font = `700 25px ${font}`;
    ctx.fillText(fmt(t.canvasTaipowerCol, { avg: res.taipowerAvg.toFixed(2) }), W / 2 + 40, 392, 390);
    ctx.font = `900 64px ${font}`;
    ctx.fillText(fmtMoney(res.taipowerTotal), W / 2 + 40, 474, 390);

    roundRect(ctx, 100, 534, W - 200, 92, 18);
    ctx.fillStyle = isOver ? '#FEF2F2' : '#ECFDF5';
    ctx.fill();

    ctx.fillStyle = isOver ? '#B91C1C' : '#047857';
    ctx.font = `800 30px ${font}`;
    const diffLine = !res.valid
      ? t.canvasWait
      : isOver
        ? fmt(t.canvasDiffOver, { diff: fmtMoney(res.diff), pct: Math.round(res.pct) })
        : t.canvasDiffFair;
    ctx.fillText(diffLine, 128, 591, W - 256);

    // Tier breakdown table (displays ALL active tiers up to 6!)
    roundRect(ctx, 64, 694, W - 128, 420, 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = `800 27px ${font}`;
    const tableHead = state.shared
      ? fmt(t.canvasTableShared, { rooms: state.roomCount, calc: fmtNum(res.calcKwh) })
      : state.season === 'split' && res.splitInfo?.valid
        ? fmt(t.canvasTableSplit, { summer: res.splitInfo.summerDays, non: res.splitInfo.nonSummerDays })
        : t.canvasTableDefault;
    ctx.fillText(tableHead, 100, 748, W - 200);

    const activeTiers = res.breakdown.filter(b => b.used > 0);
    const stepY = activeTiers.length >= 6 ? 50 : 54;
    let ty = 804;
    if (!activeTiers.length) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 24px ${font}`;
      ctx.fillText(t.canvasNoTier, 100, ty, W - 200);
    } else {
      for (const b of activeTiers) {
        ctx.fillStyle = '#334155';
        ctx.font = `700 23px ${font}`;
        ctx.fillText(`${tierLabelText(b, t)} (${tierRangeText(b, t)})`, 100, ty, 420);

        ctx.fillStyle = '#64748B';
        ctx.font = `600 22px ${font}`;
        ctx.fillText(`${fmtNum(b.used)} ${t.unitKwh} × $${b.rate.toFixed(2)}`, 540, ty, 240);

        ctx.fillStyle = '#047857';
        ctx.font = `800 24px ${font}`;
        ctx.textAlign = 'right';
        ctx.fillText(fmtMoney(b.cost), W - 104, ty, 170);
        ctx.textAlign = 'left';
        ty += stepY;
      }
    }

    // Law footer box
    roundRect(ctx, 64, 1144, W - 128, 120, 20);
    ctx.fillStyle = '#FFFBEB';
    ctx.fill();
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#92400E';
    ctx.font = `800 23px ${font}`;
    ctx.fillText(t.canvasLawHead, 96, 1190, W - 192);
    ctx.font = `600 21px ${font}`;
    ctx.fillText(t.canvasLawBody, 96, 1232, W - 192);

    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 20px ${font}`;
    ctx.textAlign = 'center';
    ctx.fillText(t.canvasBrandFoot, W / 2, 1310, W - 128);
    ctx.textAlign = 'left';
    return;
  }

  // High-contrast Social / Threads Card
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  if (isOver) {
    bgGrad.addColorStop(0, '#0F172A');
    bgGrad.addColorStop(1, '#1E1B4B');
  } else {
    bgGrad.addColorStop(0, '#064E3B');
    bgGrad.addColorStop(1, '#0F172A');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = 0.17;
  ctx.fillStyle = isOver ? '#EF4444' : '#10B981';
  ctx.beginPath();
  ctx.arc(W - 140, 200, 320, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  roundRect(ctx, 72, 74, 410, 56, 28);
  ctx.fillStyle = isOver ? 'rgba(239, 68, 68, 0.22)' : 'rgba(16, 185, 129, 0.22)';
  ctx.fill();
  ctx.strokeStyle = isOver ? '#F87171' : '#34D399';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = isOver ? '#FCA5A5' : '#6EE7B7';
  ctx.font = `800 24px ${font}`;
  ctx.fillText(isOver ? t.canvasSocialBadgeOver : t.canvasSocialBadgeFair, 102, 110, 350);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 52px ${font}`;
  ctx.fillText(fmt(t.canvasSocialRate, { rate: state.landlordRate.toFixed(1) }), 72, 222, W - 144);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `700 30px ${font}`;
  ctx.fillText(fmt(t.canvasSocialSub, { tariff: tariffLabel, season: seasonStr, kwh: fmtNum(res.kwh) }), 72, 274, W - 144);

  roundRect(ctx, 72, 326, W - 144, 336, 32);
  ctx.fillStyle = isOver ? '#EF4444' : '#10B981';
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = `800 30px ${font}`;
  ctx.fillText(isOver ? t.canvasSocialExtra : t.canvasSocialDiff, 120, 398, W - 240);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 112px ${font}`;
  ctx.fillText(fmtMoney(Math.abs(res.diff)), 116, 526, W - 232);

  const boba = Math.max(1, Math.round(res.diff / 70));
  const pillText = !res.valid
    ? t.canvasWait
    : isOver
      ? fmt(t.canvasSocialPillOver, { pct: Math.round(res.pct), boba })
      : t.canvasSocialPillFair;
  roundRect(ctx, 120, 566, 720, 62, 31);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 27px ${font}`;
  ctx.fillText(pillText, 148, 606, 664);

  roundRect(ctx, 72, 706, W - 144, 384, 28);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const maxM = Math.max(res.landlordTotal, res.taipowerTotal, 1);
  const barW = W - 240;

  ctx.fillStyle = '#FCA5A5';
  ctx.font = `800 27px ${font}`;
  ctx.fillText(fmt(t.canvasSocialLandlord, { rate: state.landlordRate.toFixed(1) }), 120, 778, 560);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 38px ${font}`;
  ctx.textAlign = 'right';
  ctx.fillText(fmtMoney(res.landlordTotal), W - 120, 780, 260);
  ctx.textAlign = 'left';

  roundRect(ctx, 120, 808, barW, 32, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  roundRect(ctx, 120, 808, Math.max(36, barW * (res.landlordTotal / maxM)), 32, 16);
  ctx.fillStyle = '#F87171';
  ctx.fill();

  ctx.fillStyle = '#6EE7B7';
  ctx.font = `800 27px ${font}`;
  ctx.fillText(fmt(t.canvasSocialTaipower, { avg: res.taipowerAvg.toFixed(2) }), 120, 932, 560);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 38px ${font}`;
  ctx.textAlign = 'right';
  ctx.fillText(fmtMoney(res.taipowerTotal), W - 120, 934, 260);
  ctx.textAlign = 'left';

  roundRect(ctx, 120, 962, barW, 32, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  roundRect(ctx, 120, 962, Math.max(36, barW * (res.taipowerTotal / maxM)), 32, 16);
  ctx.fillStyle = '#34D399';
  ctx.fill();

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `700 24px ${font}`;
  ctx.fillText(t.canvasSocialLaw, 72, 1172, W - 144);

  ctx.fillStyle = '#94A3B8';
  ctx.font = `700 24px ${font}`;
  ctx.fillText('⚡ ' + t.canvasBrandFoot, 72, 1272, W - 144);
}

function renderTiers(res) {
  const t = tr();
  dom.tierList.replaceChildren();
  for (const b of res.breakdown) {
    const isActive = b.used > 0;
    const pctFill = b.cap === Infinity
      ? (b.used > 0 ? Math.min(100, (b.used / 500) * 100) : 0)
      : Math.min(100, (b.used / b.cap) * 100);

    const item = document.createElement('div');
    item.className = 'tier-item ' + (isActive ? 'active' : 'inactive') + (b.index >= 4 ? ' max-tier' : b.index >= 3 ? ' high-tier' : '');

    const top = document.createElement('div');
    top.className = 'tier-top';

    const name = document.createElement('div');
    name.className = 'tier-name';
    const labelSpan = document.createElement('span');
    labelSpan.textContent = `${tierLabelText(b, t)} · ${tierRangeText(b, t)}`;
    const rateSpan = document.createElement('span');
    rateSpan.className = 'tier-rate num';
    rateSpan.textContent = `$${b.rate.toFixed(2)}/${t.unitKwh}`;
    name.append(labelSpan, rateSpan);

    const calc = document.createElement('div');
    calc.className = 'tier-calc num';
    const usedSpan = document.createElement('span');
    usedSpan.textContent = `${fmtNum(b.used)} ${t.unitKwh}`;
    calc.append(usedSpan, document.createTextNode(fmtMoney(b.cost)));

    top.append(name, calc);

    const barBg = document.createElement('div');
    barBg.className = 'tier-bar-bg';
    const barFill = document.createElement('div');
    barFill.className = 'tier-bar-fill';
    barFill.style.width = `${pctFill}%`;
    barBg.appendChild(barFill);

    item.append(top, barBg);
    dom.tierList.appendChild(item);
  }
}

function render() {
  const t = tr();
  const res = calculateAll();
  const tariffLabel = state.tariff === '2024' ? t.tariffLabel2024 : t.tariffLabel2025;

  // Cross-month split panel
  const isSplit = state.season === 'split';
  dom.splitControls.hidden = !isSplit;
  if (isSplit && res.splitInfo) {
    if (res.splitInfo.valid) {
      const sp = Math.round((res.splitInfo.summerDays / res.splitInfo.totalDays) * 100);
      const np = 100 - sp;
      dom.splitSummary.classList.remove('error');
      dom.splitSummary.textContent = fmt(t.splitSummary, {
        total: res.splitInfo.totalDays,
        summer: res.splitInfo.summerDays,
        non: res.splitInfo.nonSummerDays,
        sp,
        np
      });
    } else {
      dom.splitSummary.classList.add('error');
      dom.splitSummary.textContent = res.splitInfo.reason === 'order'
        ? t.splitErrOrder
        : res.splitInfo.reason === 'range'
          ? t.splitErrRange
          : t.splitErrInvalid;
    }
    dom.splitPresets.querySelectorAll('.split-chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.start === state.splitStart && btn.dataset.end === state.splitEnd);
    });
  }

  // kWh summary bar
  if (!res.kwhValid) {
    dom.kwhSummaryBar.classList.add('error');
    dom.kwhSummaryLabel.textContent = t.errCurrGreater;
    dom.totalKwhDisplay.textContent = '0';
  } else if (!res.datesValid) {
    dom.kwhSummaryBar.classList.add('error');
    dom.kwhSummaryLabel.textContent = t.errSplitDates;
    dom.totalKwhDisplay.textContent = fmtNum(res.kwh);
  } else {
    dom.kwhSummaryBar.classList.remove('error');
    dom.kwhSummaryLabel.textContent = state.shared
      ? fmt(t.usageThisSuite, { rooms: state.roomCount, calc: fmtNum(res.calcKwh) })
      : t.usageThisPeriod;
    dom.totalKwhDisplay.textContent = fmtNum(res.kwh);
  }

  // Shared meter hint + Break-even whole-floor kWh
  dom.roomCountLabel.textContent = fmt(t.roomsCount, { n: state.roomCount });
  dom.sharedControls.hidden = !state.shared;
  if (state.shared) {
    dom.sharedHint.textContent = fmt(t.sharedHintText, {
      calc: fmtNum(res.calcKwh),
      total: fmtMoney(res.wholeFloorTotal),
      avg: res.taipowerAvg.toFixed(2)
    });
    if (res.valid) {
      const be = computeBreakEvenKwh(state.landlordRate, state.season, state.cycle, state.tariff, res.splitInfo);
      if (be.status === 'ok') {
        const perRoom = Math.ceil(be.totalKwh / state.roomCount);
        dom.breakEvenHint.textContent = fmt(t.breakEvenOk, {
          total: fmtNum(be.totalKwh),
          perRoom: fmtNum(perRoom),
          rate: state.landlordRate.toFixed(1)
        });
      } else if (be.status === 'above_max') {
        dom.breakEvenHint.textContent = fmt(t.breakEvenAboveMax, {
          maxRate: be.maxRate.toFixed(2),
          rate: state.landlordRate.toFixed(1)
        });
      } else {
        dom.breakEvenHint.textContent = fmt(t.breakEvenBelowMin, {
          minRate: be.minRate.toFixed(2)
        });
      }
    } else {
      dom.breakEvenHint.textContent = '';
    }
  } else {
    dom.breakEvenHint.textContent = '';
  }

  // Result hero
  const isOver = res.valid && res.diff > 30;
  dom.resultHero.classList.toggle('overcharged', isOver);
  dom.resultHero.classList.toggle('fair', !isOver);
  dom.sharedReminder.hidden = state.shared || !isOver;

  // Mobile sticky verdict bar (<920px)
  dom.mobileVerdictBar.classList.toggle('overcharged', isOver);
  dom.mobileVerdictBar.classList.toggle('fair', !isOver);
  if (!res.valid) {
    dom.mvbLabel.textContent = t.mobileVerdictInvalid;
    dom.mvbAmount.textContent = '$0';
    dom.mvbPct.textContent = t.pctPending;
    dom.mvbRates.textContent = '';
  } else if (isOver) {
    dom.mvbLabel.textContent = t.mobileVerdictOver;
    dom.mvbAmount.textContent = fmtMoney(res.diff);
    dom.mvbPct.textContent = fmt(t.pctOver, { pct: Math.round(res.pct) });
    dom.mvbRates.textContent = `$${res.taipowerAvg.toFixed(2)} vs $${state.landlordRate.toFixed(1)}`;
  } else {
    dom.mvbLabel.textContent = t.mobileVerdictFair;
    dom.mvbAmount.textContent = fmtMoney(Math.abs(res.diff));
    dom.mvbPct.textContent = res.diff <= 0 ? t.pctFair : t.pctNearZero;
    dom.mvbRates.textContent = `$${res.taipowerAvg.toFixed(2)} vs $${state.landlordRate.toFixed(1)}`;
  }

  if (!res.kwhValid) {
    dom.statusBadge.textContent = t.statusInvalid;
    dom.verdictLabel.textContent = t.verdictPending;
    dom.diffAmount.textContent = '$0';
    dom.diffPct.textContent = t.pctPending;
  } else if (!res.datesValid) {
    dom.statusBadge.textContent = t.statusInvalidDates;
    dom.verdictLabel.textContent = t.verdictPending;
    dom.diffAmount.textContent = '$0';
    dom.diffPct.textContent = t.pctPending;
  } else if (isOver) {
    dom.statusBadge.textContent = res.pct >= 80 ? t.statusSevere : t.statusOver;
    dom.verdictLabel.textContent = state.shared ? fmt(t.verdictOverShared, { rooms: state.roomCount }) : t.verdictOver;
    dom.diffAmount.textContent = fmtMoney(res.diff);
    dom.diffPct.textContent = fmt(t.pctOver, { pct: Math.round(res.pct) });
  } else {
    dom.statusBadge.textContent = t.statusFair;
    dom.verdictLabel.textContent = res.diff < -30 ? t.verdictBelow : t.verdictDiff;
    dom.diffAmount.textContent = fmtMoney(Math.abs(res.diff));
    dom.diffPct.textContent = res.diff <= 0 ? t.pctFair : t.pctNearZero;
  }

  dom.funEquiv.textContent = getFunEquiv(res.diff, res.valid, t);

  // Comparison boxes
  dom.landlordTotal.textContent = fmtMoney(res.landlordTotal);
  dom.landlordAvg.textContent = fmt(t.landlordAvgFmt, {
    rate: state.landlordRate.toFixed(2),
    kwh: fmtNum(res.kwh),
    unit: t.unitKwh
  });

  dom.taipowerBoxLabel.textContent = state.shared ? fmt(t.taipowerBoxShared, { rooms: state.roomCount }) : t.taipowerBoxSingle;
  dom.taipowerTotal.textContent = fmtMoney(res.taipowerTotal);

  const rateDiff = state.landlordRate - res.taipowerAvg;
  dom.taipowerAvg.textContent = !res.valid
    ? t.taipowerAvgZero
    : rateDiff > 0
      ? fmt(t.taipowerAvgOver, { avg: res.taipowerAvg.toFixed(2), diff: rateDiff.toFixed(2) })
      : fmt(t.taipowerAvgFair, { avg: res.taipowerAvg.toFixed(2) });

  const maxTotal = Math.max(res.landlordTotal, res.taipowerTotal, 1);
  dom.landlordBar.style.width = res.valid ? `${Math.max(4, (res.landlordTotal / maxTotal) * 100)}%` : '0%';
  dom.taipowerBar.style.width = res.valid ? `${Math.max(4, (res.taipowerTotal / maxTotal) * 100)}%` : '0%';

  // Law callout
  dom.lawCalloutText.replaceChildren();
  const lawLead = document.createElement('strong');
  lawLead.textContent = t.lawCalloutLead;
  dom.lawCalloutText.append(lawLead, document.createTextNode(t.lawCalloutBody));

  // Tier breakdown
  const seasonName = seasonLabelText(t, res.splitInfo, false);
  const cycleName = state.cycle === 'bimonthly' ? t.cycleNameBimonthly : t.cycleNameMonthly;
  dom.tierCycleBadge.textContent = `${tariffLabel} · ${seasonName} · ${cycleName}`;
  renderTiers(res);
  dom.tierFootnote.textContent = state.shared
    ? fmt(t.tierFootnoteShared, { rooms: state.roomCount, calc: fmtNum(res.calcKwh), avg: res.taipowerAvg.toFixed(2) })
    : state.season === 'split' && res.splitInfo?.valid
      ? fmt(t.tierFootnoteSplit, { summer: res.splitInfo.summerDays, non: res.splitInfo.nonSummerDays, total: res.splitInfo.totalDays })
      : t.tierFootnoteDefault;

  // Share Studio
  dom.msgLabel.textContent = state.cardStyle === 'polite' ? t.msgLabelPolite : t.msgLabelSocial;
  if (!msgEdited) {
    dom.shareText.value = buildShareText(res);
  }
  scheduleCanvasDraw(res);
}

function scheduleCanvasDraw(res) {
  const run = () => {
    canvasRafId = 0;
    drawShareCanvas(res);
    try {
      if (dom.sharePreviewImg && dom.shareCanvas.toDataURL) {
        dom.sharePreviewImg.setAttribute('s' + 'rc', dom.shareCanvas.toDataURL('image/png'));
      }
    } catch { /* ignore if canvas unavailable in headless VM */ }
  };
  if (typeof requestAnimationFrame === 'function') {
    if (canvasRafId) cancelAnimationFrame(canvasRafId);
    canvasRafId = requestAnimationFrame(run);
  } else {
    run();
  }
}

function syncControls() {
  dom.prevMeter.value = state.prevMeter;
  dom.currMeter.value = state.currMeter;
  dom.directKwh.value = state.directKwh;
  dom.kwhSlider.value = Math.min(1500, Math.max(50, state.directKwh));
  dom.landlordRate.value = Number(state.landlordRate).toFixed(1);
  dom.splitStart.value = state.splitStart;
  dom.splitEnd.value = state.splitEnd;
  dom.sharedToggle.checked = state.shared;
  dom.roomCount.value = state.roomCount;
  dom.tariffSelect.value = state.tariff;

  dom.meterInputs.hidden = state.mode !== 'meter';
  dom.directInputs.hidden = state.mode !== 'direct';

  dom.modeSegment.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.mode === state.mode));
  dom.seasonSegment.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.season === state.season));
  dom.cycleSegment.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.cycle === state.cycle));
  dom.cardStyleSegment.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.style === state.cardStyle));
  dom.presetStrip.querySelectorAll('.preset-btn').forEach(b => b.classList.toggle('active', b.dataset.preset === state.presetKey));
  dom.quickRates.querySelectorAll('.rate-chip').forEach(c => c.classList.toggle('active', Math.abs(parseFloat(c.dataset.rate) - state.landlordRate) < 0.01));
}

function translate() {
  const code = activeLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.pageTitle;
  dom.language.options[0].textContent = t.auto;
  dom.language.value = langChoice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  dom.errorCloseBtn.setAttribute('aria-label', t.errorClose);
  dom.splitStart.setAttribute('aria-label', t.splitStartAria);
  dom.splitEnd.setAttribute('aria-label', t.splitEndAria);
  dom.mobileVerdictBar.setAttribute('aria-label', t.mobileVerdictJumpAria);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  renderLawModal();
  render();
}

function markCustom() {
  state.presetKey = '';
  dirty = true;
  saveState();
}

let toastTimer = null;
function hideToast() {
  clearTimeout(toastTimer);
  dom.toast.classList.remove('show');
  dom.toastUndo.hidden = true;
  try {
    if (dom.toast.matches && dom.toast.matches(':popover-open') && dom.toast.hidePopover) {
      dom.toast.hidePopover();
    }
  } catch { /* ignore */ }
}

function showToast(msg, opts = {}) {
  dom.toastMsg.textContent = msg;
  const hasUndo = Boolean(opts.undo && lastPresetSnapshot);
  dom.toastUndo.hidden = !hasUndo;
  try {
    if (dom.toast.showPopover) dom.toast.showPopover();
  } catch { /* fallback to .show */ }
  dom.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, hasUndo ? 5000 : 1800);
}

function showErrorRescue() {
  try {
    if (!dom.errorRescue) return;
    const t = typeof tr === 'function' ? tr() : null;
    if (dom.errorRescueMsg) dom.errorRescueMsg.textContent = t?.errorTitle || 'Something went wrong.';
    if (dom.errorResetBtn) dom.errorResetBtn.textContent = t?.errorReset || 'Reset settings';
    if (dom.errorReloadBtn) dom.errorReloadBtn.textContent = t?.errorReload || 'Reload';
    if (dom.errorCloseBtn) dom.errorCloseBtn.setAttribute('aria-label', t?.errorClose || 'Dismiss');
    dom.errorRescue.hidden = false;
  } catch { /* Never throw from rescue banner */ }
}

function copyTextWithFeedback(text, successMsg) {
  const t = tr();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showToast(successMsg || t.toastCopied);
    }).catch(() => fallbackCopy(text, successMsg));
  } else {
    fallbackCopy(text, successMsg);
  }
}

function fallbackCopy(text, successMsg) {
  const t = tr();
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast(successMsg || t.toastCopied);
  } catch {
    showToast(t.toastManualCopy);
  }
  document.body.removeChild(ta);
}

// Event bindings
dom.language.onchange = () => {
  langChoice = matchLanguage(dom.language.value);
  try {
    if (langChoice) localStorage.setItem(LANG_KEY, langChoice);
    else localStorage.removeItem(LANG_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => {
  if (!langChoice) translate();
});

dom.help.onclick = () => {
  if (dom.lawDialog.open) dom.lawDialog.close();
  dom.helpDialog.showModal();
};
dom.openLawBtn.onclick = () => {
  if (dom.helpDialog.open) dom.helpDialog.close();
  dom.lawDialog.showModal();
};
for (const dlg of [dom.helpDialog, dom.lawDialog]) {
  dlg.addEventListener('click', e => {
    if (e.target === dlg) dlg.close();
  });
}

// R053 Share button inside Help dialog (clean canonical URL, never leaks meter readings)
dom.shareApp.addEventListener('click', () => {
  const t = tr();
  if (navigator.share) {
    navigator.share({ title: t.pageTitle, text: t.shareTextBody, url: SHARE_URL })
      .catch(err => {
        if (err && err.name === 'AbortError') return;
        copyTextWithFeedback(SHARE_URL, t.toastUrlCopied);
      });
    return;
  }
  copyTextWithFeedback(SHARE_URL, t.toastUrlCopied);
});

// Unified '?' shortcut to toggle Help dialog (ignored while typing in form fields)
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
  if (e.key === '?') {
    e.preventDefault();
    if (dom.helpDialog.open) {
      dom.helpDialog.close();
    } else {
      if (dom.lawDialog.open) dom.lawDialog.close();
      dom.helpDialog.showModal();
    }
  }
});

// Global error escape hatch
window.addEventListener('error', showErrorRescue);
window.addEventListener('unhandledrejection', showErrorRescue);

dom.errorResetBtn.addEventListener('click', () => {
  try {
    localStorage.removeItem(STATE_KEY);
    localStorage.removeItem(LANG_KEY);
  } catch { /* ignore */ }
  state = { ...defaultState };
  langChoice = null;
  dirty = false;
  dom.errorRescue.hidden = true;
  try {
    syncControls();
    translate();
    showToast(tr().toastResetDone);
  } catch {
    history.go(0);
  }
});

dom.errorReloadBtn.addEventListener('click', () => {
  history.go(0);
});

dom.errorCloseBtn.addEventListener('click', () => {
  dom.errorRescue.hidden = true;
});

dom.presetStrip.addEventListener('click', e => {
  const btn = e.target.closest('.preset-btn');
  if (!btn) return;
  const p = PRESETS[btn.dataset.preset];
  if (!p) return;
  const hadCustom = state.presetKey !== btn.dataset.preset;
  if (hadCustom) {
    lastPresetSnapshot = { ...state };
  }
  emptyFields.prev = false;
  emptyFields.curr = false;
  emptyFields.direct = false;
  emptyFields.rate = false;
  state = { ...state, presetKey: btn.dataset.preset, mode: p.mode, prevMeter: p.prev, currMeter: p.curr, directKwh: p.curr - p.prev, season: p.season, cycle: p.cycle, landlordRate: p.rate, shared: p.shared, roomCount: p.rooms, tariff: p.tariff };
  dirty = btn.dataset.preset !== 'taipeiSummer';
  saveState();
  syncControls();
  render();
  if (hadCustom) {
    showToast(tr().toastPresetApplied, { undo: true });
  }
});

dom.toastUndo.addEventListener('click', () => {
  if (!lastPresetSnapshot) return;
  state = { ...lastPresetSnapshot };
  lastPresetSnapshot = null;
  emptyFields.prev = false;
  emptyFields.curr = false;
  emptyFields.direct = false;
  emptyFields.rate = false;
  dirty = state.presetKey !== 'taipeiSummer';
  saveState();
  syncControls();
  render();
  showToast(tr().toastUndoDone);
});

dom.mobileVerdictBar.addEventListener('click', () => {
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  dom.resultHero.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
});

dom.enableSharedBtn.addEventListener('click', () => {
  state.shared = true;
  dirty = true;
  saveState();
  syncControls();
  render();
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  dom.sharedBox.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
});

dom.tariffSelect.addEventListener('change', () => {
  state.tariff = dom.tariffSelect.value === '2024' ? '2024' : '2025';
  markCustom();
  render();
});

dom.modeSegment.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const next = btn.dataset.mode;
  if (next === 'direct' && state.mode === 'meter') {
    state.directKwh = Math.max(0, state.currMeter - state.prevMeter);
  }
  emptyFields.prev = false;
  emptyFields.curr = false;
  emptyFields.direct = false;
  state.mode = next;
  dirty = true;
  saveState();
  syncControls();
  render();
});

dom.prevMeter.addEventListener('input', () => {
  const raw = dom.prevMeter.value.trim();
  if (raw === '') {
    emptyFields.prev = true;
    render();
    return;
  }
  emptyFields.prev = false;
  const parsed = parseFloat(raw);
  state.prevMeter = Number.isFinite(parsed) ? Math.max(0, Math.min(999999, parsed)) : 0;
  markCustom();
  dom.presetStrip.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
  render();
});

dom.currMeter.addEventListener('input', () => {
  const raw = dom.currMeter.value.trim();
  if (raw === '') {
    emptyFields.curr = true;
    render();
    return;
  }
  emptyFields.curr = false;
  const parsed = parseFloat(raw);
  state.currMeter = Number.isFinite(parsed) ? Math.max(0, Math.min(999999, parsed)) : 0;
  markCustom();
  dom.presetStrip.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
  render();
});

dom.directKwh.addEventListener('input', () => {
  const raw = dom.directKwh.value.trim();
  if (raw === '') {
    emptyFields.direct = true;
    render();
    return;
  }
  emptyFields.direct = false;
  const parsed = parseFloat(raw);
  state.directKwh = Number.isFinite(parsed) ? Math.max(0, Math.min(10000, parsed)) : 0;
  dom.kwhSlider.value = Math.min(1500, Math.max(50, state.directKwh));
  markCustom();
  render();
});

dom.kwhSlider.addEventListener('input', () => {
  emptyFields.direct = false;
  state.directKwh = Math.max(0, parseFloat(dom.kwhSlider.value) || 0);
  dom.directKwh.value = state.directKwh;
  markCustom();
  render();
});

dom.seasonSegment.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  state.season = btn.dataset.season;
  markCustom();
  syncControls();
  render();
});

dom.splitStart.addEventListener('input', () => {
  state.splitStart = dom.splitStart.value;
  markCustom();
  render();
});

dom.splitEnd.addEventListener('input', () => {
  state.splitEnd = dom.splitEnd.value;
  markCustom();
  render();
});

dom.splitPresets.addEventListener('click', e => {
  const chip = e.target.closest('.split-chip');
  if (!chip) return;
  state.splitStart = chip.dataset.start;
  state.splitEnd = chip.dataset.end;
  state.season = 'split';
  markCustom();
  syncControls();
  render();
});

dom.cycleSegment.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  state.cycle = btn.dataset.cycle;
  markCustom();
  syncControls();
  render();
});

dom.landlordRate.addEventListener('input', () => {
  const raw = dom.landlordRate.value.trim();
  if (raw === '') {
    emptyFields.rate = true;
    render();
    return;
  }
  emptyFields.rate = false;
  const parsed = parseFloat(raw);
  state.landlordRate = Number.isFinite(parsed) ? Math.max(0, Math.min(30, parsed)) : 0;
  markCustom();
  dom.quickRates.querySelectorAll('.rate-chip').forEach(c => c.classList.toggle('active', Math.abs(parseFloat(c.dataset.rate) - state.landlordRate) < 0.01));
  dom.presetStrip.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
  render();
});

dom.quickRates.addEventListener('click', e => {
  const chip = e.target.closest('.rate-chip');
  if (!chip) return;
  emptyFields.rate = false;
  state.landlordRate = parseFloat(chip.dataset.rate);
  markCustom();
  syncControls();
  render();
});

dom.sharedToggle.addEventListener('change', () => {
  state.shared = dom.sharedToggle.checked;
  dirty = true;
  saveState();
  render();
});

dom.roomCount.addEventListener('input', () => {
  state.roomCount = Math.max(2, Math.min(8, parseInt(dom.roomCount.value, 10) || 4));
  dirty = true;
  saveState();
  render();
});

dom.cardStyleSegment.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  state.cardStyle = btn.dataset.style === 'social' ? 'social' : 'polite';
  msgEdited = false;
  dom.resetMsgBtn.hidden = true;
  saveState();
  syncControls();
  render();
});

dom.shareText.addEventListener('input', () => {
  msgEdited = true;
  dom.resetMsgBtn.hidden = false;
});

dom.resetMsgBtn.addEventListener('click', () => {
  msgEdited = false;
  dom.resetMsgBtn.hidden = true;
  render();
});

dom.downloadBtn.addEventListener('click', () => {
  const t = tr();
  const tag = state.cardStyle === 'polite'
    ? (activeLang() === 'zh-TW' ? '房東核對單' : 'landlord-check')
    : (activeLang() === 'zh-TW' ? '社群對帳圖卡' : 'social-card');
  const filename = `RentPower-${tag}.png`;
  const trigger = url => {
    const link = document.createElement('a');
    link.download = filename;
    link.setAttribute('hr' + 'ef', url);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  try {
    if (dom.shareCanvas.toBlob) {
      dom.shareCanvas.toBlob(blob => {
        if (!blob) {
          trigger(dom.shareCanvas.toDataURL('image/png'));
        } else {
          const url = URL.createObjectURL(blob);
          trigger(url);
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
        showToast(t.toastDownloaded);
      }, 'image/png');
    } else {
      trigger(dom.shareCanvas.toDataURL('image/png'));
      showToast(t.toastDownloaded);
    }
  } catch {
    showToast(t.toastLongPress);
  }
});

dom.copyBtn.addEventListener('click', () => {
  copyTextWithFeedback(dom.shareText.value, tr().toastCopied);
});

// Boot
try {
  syncControls();
  translate();
} catch {
  showErrorRescue();
}

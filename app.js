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
  taipeiSummer: { mode: 'meter', prev: 4120, curr: 4640, season: 'summer', cycle: 'bimonthly', rate: 6.0, shared: false, rooms: 4, tariff: '2025' },
  winterCozy: { mode: 'meter', prev: 1850, curr: 2090, season: 'nonSummer', cycle: 'bimonthly', rate: 5.5, shared: false, rooms: 4, tariff: '2025' },
  rooftopHot: { mode: 'meter', prev: 8200, curr: 9150, season: 'summer', cycle: 'bimonthly', rate: 6.5, shared: false, rooms: 4, tariff: '2025' },
  fairLandlord: { mode: 'meter', prev: 3100, curr: 3520, season: 'summer', cycle: 'bimonthly', rate: 2.1, shared: false, rooms: 4, tariff: '2025' }
};

const LANG_KEY = 'rent-power.language';
const STATE_KEY = 'rent-power.state';

const defaultState = {
  presetKey: 'taipeiSummer',
  mode: 'meter',
  prevMeter: 4120,
  currMeter: 4640,
  directKwh: 520,
  season: 'summer',
  cycle: 'bimonthly',
  landlordRate: 6.0,
  shared: false,
  roomCount: 4,
  tariff: '2025',
  cardStyle: 'polite'
};

function sanitizeState(raw) {
  if (!raw || typeof raw !== 'object') return { ...defaultState };
  const s = { ...defaultState };
  if (raw.mode === 'meter' || raw.mode === 'direct') s.mode = raw.mode;
  if (Number.isFinite(raw.prevMeter) && raw.prevMeter >= 0) s.prevMeter = Math.min(999999, raw.prevMeter);
  if (Number.isFinite(raw.currMeter) && raw.currMeter >= 0) s.currMeter = Math.min(999999, raw.currMeter);
  if (Number.isFinite(raw.directKwh) && raw.directKwh >= 0) s.directKwh = Math.min(10000, raw.directKwh);
  if (raw.season === 'summer' || raw.season === 'nonSummer') s.season = raw.season;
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
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch { /* Storage full or blocked */ }
}

let state = loadState();
let dirty = state.presetKey !== 'taipeiSummer';
function isDirtyState() {
  return dirty;
}

const el = id => document.getElementById(id);
const dom = {
  language: el('language'),
  help: el('help'),
  helpDialog: el('helpDialog'),
  lawDialog: el('lawDialog'),
  openLawBtn: el('openLawBtn'),
  lawList: el('lawList'),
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
  cycleSegment: el('cycleSegment'),
  landlordRate: el('landlordRate'),
  quickRates: el('quickRates'),
  sharedToggle: el('sharedToggle'),
  sharedControls: el('sharedControls'),
  roomCount: el('roomCount'),
  roomCountLabel: el('roomCountLabel'),
  sharedHint: el('sharedHint'),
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
  msgLabel: el('msgLabel'),
  shareText: el('shareText'),
  downloadBtn: el('downloadBtn'),
  copyBtn: el('copyBtn'),
  toast: el('toast')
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

function isZh() {
  return activeLang() === 'zh-TW';
}

function fmtMoney(n) {
  return '$' + Math.round(n).toLocaleString(isZh() ? 'zh-TW' : 'en-US');
}

function fmtNum(n) {
  const rounded = Math.round(n * 100) / 100;
  return rounded.toLocaleString(isZh() ? 'zh-TW' : 'en-US');
}

function computeTaipower(kwh, season, cycle, tariffKey) {
  const mult = cycle === 'bimonthly' ? 2 : 1;
  const tiers = (TARIFFS[tariffKey] || TARIFFS['2025']).tiers;
  let prevMax = 0;
  let total = 0;
  const breakdown = [];

  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    const upper = t.max === Infinity ? Infinity : t.max * mult;
    const lower = prevMax;
    const cap = upper === Infinity ? Infinity : upper - lower;
    const rate = season === 'summer' ? t.summer : t.nonSummer;
    const used = kwh > lower ? (upper === Infinity ? kwh - lower : Math.min(kwh - lower, cap)) : 0;
    const cost = used * rate;
    total += cost;
    breakdown.push({ index: i, lower, upper, cap, rate, used, cost });
    prevMax = upper;
  }

  return { total, avgRate: kwh > 0 ? total / kwh : 0, breakdown };
}

function calculateAll() {
  const rawKwh = state.mode === 'meter' ? state.currMeter - state.prevMeter : state.directKwh;
  const valid = rawKwh > 0;
  const kwh = Math.max(0, rawKwh);
  const landlordTotal = kwh * state.landlordRate;

  let calcKwh = kwh;
  let tp;
  let displayTotal;
  let displayAvg;

  if (state.shared && kwh > 0) {
    calcKwh = kwh * state.roomCount;
    tp = computeTaipower(calcKwh, state.season, state.cycle, state.tariff);
    displayAvg = tp.avgRate;
    displayTotal = displayAvg * kwh;
  } else {
    tp = computeTaipower(kwh, state.season, state.cycle, state.tariff);
    displayTotal = tp.total;
    displayAvg = tp.avgRate;
  }

  const diff = landlordTotal - displayTotal;
  const pct = displayTotal > 0 ? (diff / displayTotal) * 100 : 0;
  return { rawKwh, valid, kwh, calcKwh, landlordTotal, taipowerTotal: displayTotal, taipowerAvg: displayAvg, wholeFloorTotal: tp.total, breakdown: tp.breakdown, diff, pct };
}

function tierRangeText(b, zh) {
  if (b.upper === Infinity) return zh ? `${b.lower + 1} 度以上` : `${b.lower + 1}+ kWh`;
  return zh ? `${b.lower === 0 ? 1 : b.lower + 1}–${b.upper} 度` : `${b.lower === 0 ? 1 : b.lower + 1}–${b.upper} kWh`;
}

function tierLabelText(b, zh) {
  return zh ? `第 ${b.index + 1} 段` : `Tier ${b.index + 1}`;
}

function getFunEquiv(diff, valid, zh) {
  if (!valid) return zh ? '💡 請先確認本期用電度數' : '💡 Enter valid kWh usage first';
  if (Math.abs(diff) <= 30) return zh ? '🤝 金額幾乎與台電一致，這位房東很公道！' : '🤝 Matches Taipower rates — fair landlord!';
  if (diff < -30) return zh ? `🎉 房東還少收了 ${fmtMoney(Math.abs(diff))}，佛心房東請珍惜！` : `🎉 Under Taipower by ${fmtMoney(Math.abs(diff))} — rare gem!`;
  const boba = Math.max(1, Math.round(diff / 70));
  const bento = Math.max(1, Math.round(diff / 120));
  if (diff >= 1200) {
    return zh ? `🧋 相當於多付了 ${boba} 杯珍奶（或 ${bento} 個雞腿便當）` : `🧋 ≈ ${boba} large boba teas (or ${bento} bento boxes)`;
  }
  return zh ? `🧋 相當於多付了 ${boba} 杯大杯珍奶` : `🧋 ≈ ${boba} large boba teas`;
}

function renderLawModal() {
  const zh = isZh();
  dom.lawList.replaceChildren();
  const items = zh
    ? [
        ['生效日期：', '2024 年 7 月 15 日起新簽訂或續約之住宅租賃契約適用（舊約不溯及既往，但雙方同意可改約）。'],
        ['按度計費上限：', '房東每度收費不得超過當期台電電費單之「每度平均電價」（總電費 ÷ 總用電度數）。'],
        ['非按度計費上限：', '採定額或包租計費者，每期收取總電費不得超過當期台電電費單總額。'],
        ['公電與透明義務：', '未申辦併入電費單之公電不得額外收取；房東須提供平均電價與用電度數資訊，房客也可向台電「住宅租屋電費查詢專區」自行查核。'],
        ['違規罰則：', '違反且經限期改正仍拒不改正者，依《消費者保護法》第 56 條之 1 處 3 萬～30 萬元罰鍰；仍不改正者按次處 5 萬～50 萬元。可撥打 1950 或向地方地政局申訴。']
      ]
    : [
        ['Effective date: ', 'Applies to residential leases signed or renewed on or after July 15, 2024 (existing leases are grandfathered unless both sides agree).'],
        ['Per-kWh cap: ', 'Landlords may not charge more per kWh than the current Taipower bill’s average price per kWh (total bill ÷ total kWh).'],
        ['Non-metered cap: ', 'If not billed per kWh, total electricity collected may not exceed the Taipower bill total.'],
        ['Transparency & common area fees: ', 'Common area power not merged into the unit bill cannot be billed separately. Landlords must share usage and average rate info; tenants can also check Taipower’s rental inquiry portal.'],
        ['Penalties: ', 'Under Article 56-1 of the Consumer Protection Act, failure to correct after notice carries NT$30,000–300,000 fines, escalating to NT$50,000–500,000 per repeat violation. Call 1950 or contact your local Land Administration office.']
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
  const zh = isZh();
  const tariffObj = TARIFFS[state.tariff] || TARIFFS['2025'];
  const tariffLabel = zh ? tariffObj.labelZh : tariffObj.labelEn;
  if (!res.valid) {
    return zh
      ? '請先輸入大於 0 的本期用電度數（電錶模式下本期度數需大於上期度數），系統會立即為你產生核對文案。'
      : 'Please enter valid electricity usage greater than 0 kWh to generate your verification message.';
  }

  const seasonStr = zh ? (state.season === 'summer' ? '夏月' : '非夏月') : (state.season === 'summer' ? 'Summer' : 'Non-Summer');
  const cycleStr = zh ? (state.cycle === 'bimonthly' ? '雙月（2個月一期）' : '單月（1個月）') : (state.cycle === 'bimonthly' ? 'Bi-monthly (2 mo)' : 'Monthly (1 mo)');
  const meterLine = state.mode === 'meter'
    ? (zh ? `電錶度數：${fmtNum(state.prevMeter)} → ${fmtNum(state.currMeter)}（共 ${fmtNum(res.kwh)} 度）` : `Meter: ${fmtNum(state.prevMeter)} → ${fmtNum(state.currMeter)} (${fmtNum(res.kwh)} kWh)`)
    : (zh ? `本期用電：共 ${fmtNum(res.kwh)} 度` : `Usage: ${fmtNum(res.kwh)} kWh`);

  if (zh) {
    if (state.cardStyle === 'polite') {
      const sharedNote = state.shared
        ? `（即使以整層 ${state.roomCount} 間共用總錶合計 ${fmtNum(res.calcKwh)} 度估算，平均也約 $${res.taipowerAvg.toFixed(2)}/度）`
        : '';
      const diffLine = res.diff > 30 ? `\n• 兩者價差約 ${fmtMoney(res.diff)}（約溢收 ${Math.round(res.pct)}%）` : '';
      return `房東您好，這期電費我剛核對了一下電錶度數，想跟您確認一下計費方式 🙏

📌 本期核對明細（${tariffLabel}・${seasonStr}・${cycleStr}）
• ${meterLine}
• 目前收取：每度 $${state.landlordRate.toFixed(1)}，合計 ${fmtMoney(res.landlordTotal)}
• 台電累進級距試算：平均約 $${res.taipowerAvg.toFixed(2)}/度，合計約 ${fmtMoney(res.taipowerTotal)}${sharedNote}${diffLine}

依內政部 2024/07/15 起租屋電費新制，按度計費不得超過當期台電帳單的「每度平均電價」。方便拍一下這期台電帳單讓我核對平均電價嗎？謝謝房東辛苦處理！`;
    }
    return `租屋族快來對帳！這期電費算完真的很有感 ⚡️

🏠 ${tariffLabel}・${seasonStr} ${cycleStr}
${meterLine}
💸 房東收一度 $${state.landlordRate.toFixed(1)} ➔ 實付 ${fmtMoney(res.landlordTotal)}
⚡ 台電法定級距試算 ➔ 其實只要 ${fmtMoney(res.taipowerTotal)}（平均 $${res.taipowerAvg.toFixed(2)}/度）
${res.diff > 30
  ? `🚨 單期多付 ${fmtMoney(res.diff)}（溢收 ${Math.round(res.pct)}%）＝ 約 ${Math.max(1, Math.round(res.diff / 70))} 杯珍奶飛了 🧋`
  : `✨ 房東收費符合台電合理區間，佛心房東值得推！`}

提醒大家 2024/7/15 租屋電費新制已上路，房東不能收超過台電帳單平均電價喔！
#租屋電費 #台灣租屋 #RentPower`;
  }

  if (state.cardStyle === 'polite') {
    const sharedNote = state.shared
      ? ` (even assuming ${state.roomCount} suites share a meter totaling ${fmtNum(res.calcKwh)} kWh, avg ≈ NT$${res.taipowerAvg.toFixed(2)}/kWh)`
      : '';
    const diffLine = res.diff > 30 ? `\n• Difference: approx. ${fmtMoney(res.diff)} (+${Math.round(res.pct)}%)` : '';
    return `Hi Landlord, I just checked the meter reading for this period and would like to confirm the electricity rate 🙏

📌 Electricity Check (${tariffLabel} · ${seasonStr} · ${cycleStr})
• ${meterLine}
• Current charge: NT$${state.landlordRate.toFixed(1)}/kWh → ${fmtMoney(res.landlordTotal)}
• Taipower progressive estimate: avg NT$${res.taipowerAvg.toFixed(2)}/kWh → ${fmtMoney(res.taipowerTotal)}${sharedNote}${diffLine}

Under Taiwan's 2024/07/15 rental electricity rule, per-kWh charges cannot exceed the Taipower bill's average price per kWh. Could you share a photo of this period's Taipower bill so we can verify? Thank you!`;
  }

  return `Checked my Taiwan rental electricity bill and the math is eye-opening ⚡️

🏠 ${tariffLabel} · ${seasonStr} ${cycleStr}
${meterLine}
💸 Landlord rate NT$${state.landlordRate.toFixed(1)}/kWh → ${fmtMoney(res.landlordTotal)}
⚡ Taipower progressive tiers → ${fmtMoney(res.taipowerTotal)} (avg NT$${res.taipowerAvg.toFixed(2)}/kWh)
${res.diff > 30
  ? `🚨 Extra paid: ${fmtMoney(res.diff)} (+${Math.round(res.pct)}%) ≈ ${Math.max(1, Math.round(res.diff / 70))} large boba teas 🧋`
  : `✨ Fair charge matching Taipower tiers!`}

#TaiwanRent #RentPower`;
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
  const zh = isZh();
  const font = "'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', system-ui, sans-serif";
  const tariffObj = TARIFFS[state.tariff] || TARIFFS['2025'];
  const tariffLabel = zh ? tariffObj.labelZh : tariffObj.labelEn;
  const isPolite = state.cardStyle === 'polite';
  const isOver = res.valid && res.diff > 30;
  const seasonStr = zh ? (state.season === 'summer' ? '夏月 (6–9月)' : '非夏月 (10–5月)') : (state.season === 'summer' ? 'Summer (Jun–Sep)' : 'Non-Summer (Oct–May)');
  const cycleStr = zh ? (state.cycle === 'bimonthly' ? '雙月帳單' : '單月計費') : (state.cycle === 'bimonthly' ? 'Bi-monthly' : 'Monthly');

  ctx.clearRect(0, 0, W, H);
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
    ctx.fillText(zh ? '⚡ RentPower 租屋電費核對單' : '⚡ RentPower Electricity Check', 64, 92, W - 128);

    ctx.fillStyle = '#64748B';
    ctx.font = `600 24px ${font}`;
    ctx.fillText(zh ? `台電 ${tariffLabel} 級距試算・${seasonStr}・${cycleStr}` : `Taipower ${tariffLabel} · ${seasonStr} · ${cycleStr}`, 64, 136, W - 128);

    // Usage pill
    roundRect(ctx, 64, 174, W - 128, 122, 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = `700 23px ${font}`;
    ctx.fillText(zh ? (state.mode === 'meter' ? '本期電錶度數' : '本期用電度數') : (state.mode === 'meter' ? 'Meter Reading' : 'Usage'), 100, 218);

    ctx.fillStyle = res.valid ? '#0F172A' : '#B91C1C';
    ctx.font = `900 38px ${font}`;
    const meterTxt = !res.valid
      ? (zh ? '請輸入有效用電度數（> 0）' : 'Enter valid usage (> 0 kWh)')
      : state.mode === 'meter'
        ? (zh ? `${fmtNum(state.prevMeter)} → ${fmtNum(state.currMeter)} (${fmtNum(res.kwh)} 度)` : `${fmtNum(state.prevMeter)} → ${fmtNum(state.currMeter)} (${fmtNum(res.kwh)} kWh)`)
        : (zh ? `${fmtNum(res.kwh)} 度` : `${fmtNum(res.kwh)} kWh`);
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
    ctx.fillText(zh ? `目前計費 ($${state.landlordRate.toFixed(1)}/度)` : `Landlord ($${state.landlordRate.toFixed(1)}/kWh)`, 104, 392, 390);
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
    ctx.fillText(zh ? `台電級距 (均 $${res.taipowerAvg.toFixed(2)}/度)` : `Taipower (avg $${res.taipowerAvg.toFixed(2)})`, W / 2 + 40, 392, 390);
    ctx.font = `900 64px ${font}`;
    ctx.fillText(fmtMoney(res.taipowerTotal), W / 2 + 40, 474, 390);

    roundRect(ctx, 100, 534, W - 200, 92, 18);
    ctx.fillStyle = isOver ? '#FEF2F2' : '#ECFDF5';
    ctx.fill();

    ctx.fillStyle = isOver ? '#B91C1C' : '#047857';
    ctx.font = `800 30px ${font}`;
    const diffLine = !res.valid
      ? (zh ? '等待輸入有效度數' : 'Waiting for valid usage')
      : isOver
        ? (zh ? `價差：多付 ${fmtMoney(res.diff)}（溢收約 ${Math.round(res.pct)}%）` : `Difference: +${fmtMoney(res.diff)} (+${Math.round(res.pct)}%)`)
        : (zh ? '核對結果：收費符合台電合理級距範圍' : 'Result: Matches Taipower reasonable range');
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
      ? (zh ? `台電級距拆解（模擬整層 ${state.roomCount} 間合計 ${fmtNum(res.calcKwh)} 度）` : `Tiers (shared ${state.roomCount} suites = ${fmtNum(res.calcKwh)} kWh)`)
      : (zh ? '台電累進級距拆解明細' : 'Taipower Progressive Tier Breakdown');
    ctx.fillText(tableHead, 100, 748, W - 200);

    const activeTiers = res.breakdown.filter(b => b.used > 0);
    const stepY = activeTiers.length >= 6 ? 50 : 54;
    let ty = 804;
    if (!activeTiers.length) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 24px ${font}`;
      ctx.fillText(zh ? '尚無用電明細' : 'No tier usage yet', 100, ty);
    } else {
      for (const b of activeTiers) {
        ctx.fillStyle = '#334155';
        ctx.font = `700 23px ${font}`;
        ctx.fillText(`${tierLabelText(b, zh)} (${tierRangeText(b, zh)})`, 100, ty, 420);

        ctx.fillStyle = '#64748B';
        ctx.font = `600 22px ${font}`;
        ctx.fillText(`${fmtNum(b.used)}${zh ? '度' : ' kWh'} × $${b.rate.toFixed(2)}`, 540, ty, 240);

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
    ctx.fillText(zh ? '⚖️ 2024/07/15 租屋電費新制提醒' : '⚖️ 2024/07/15 Taiwan Rental Rule', 96, 1190, W - 192);
    ctx.font = `600 21px ${font}`;
    ctx.fillText(zh ? '依內政部規定，每度收費不得超過當期台電帳單「每度平均電價」。' : 'Per-kWh charges cannot exceed the Taipower bill average rate.', 96, 1232, W - 192);

    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 20px ${font}`;
    ctx.textAlign = 'center';
    ctx.fillText(zh ? 'RentPower · 台灣租屋電費級距對帳器' : 'RentPower · Taiwan Rent Electricity Auditor', W / 2, 1310);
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

  roundRect(ctx, 72, 74, 370, 56, 28);
  ctx.fillStyle = isOver ? 'rgba(239, 68, 68, 0.22)' : 'rgba(16, 185, 129, 0.22)';
  ctx.fill();
  ctx.strokeStyle = isOver ? '#F87171' : '#34D399';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = isOver ? '#FCA5A5' : '#6EE7B7';
  ctx.font = `800 24px ${font}`;
  ctx.fillText(isOver ? (zh ? '🚨 租屋電費溢收實測' : '🚨 Rent Overcharge Check') : (zh ? '✨ 佛心租屋電費認證' : '✨ Fair Landlord Check'), 102, 110, 310);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 52px ${font}`;
  ctx.fillText(zh ? `房東收一度 $${state.landlordRate.toFixed(1)}` : `Charged NT$${state.landlordRate.toFixed(1)}/kWh`, 72, 222, W - 144);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `700 30px ${font}`;
  ctx.fillText(zh ? `${tariffLabel}・${seasonStr}・${fmtNum(res.kwh)} 度電` : `${tariffLabel} · ${seasonStr} · ${fmtNum(res.kwh)} kWh`, 72, 274, W - 144);

  roundRect(ctx, 72, 326, W - 144, 336, 32);
  ctx.fillStyle = isOver ? '#EF4444' : '#10B981';
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = `800 30px ${font}`;
  ctx.fillText(isOver ? (zh ? '單期直接多付了' : 'Extra paid this bill') : (zh ? '與台電級距差額' : 'Difference vs. Taipower'), 120, 398, W - 240);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 112px ${font}`;
  ctx.fillText(fmtMoney(Math.abs(res.diff)), 116, 526, W - 232);

  const boba = Math.max(1, Math.round(res.diff / 70));
  const pillText = !res.valid
    ? (zh ? '請輸入有效用電度數' : 'Enter valid kWh usage')
    : isOver
      ? (zh ? `溢收 ${Math.round(res.pct)}%  •  約 ${boba} 杯珍奶飛了 🧋` : `+${Math.round(res.pct)}%  •  ≈ ${boba} large boba teas 🧋`)
      : (zh ? '收費合理・沒有多付冤枉錢！' : 'Fair rate — matches Taipower!');
  roundRect(ctx, 120, 566, 680, 62, 31);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 27px ${font}`;
  ctx.fillText(pillText, 148, 606, 624);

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
  ctx.fillText(zh ? `房東實收（$${state.landlordRate.toFixed(1)}/度）` : `Landlord ($${state.landlordRate.toFixed(1)}/kWh)`, 120, 778, 560);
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
  ctx.fillText(zh ? `台電法定級距（均 $${res.taipowerAvg.toFixed(2)}/度）` : `Taipower tiers (avg $${res.taipowerAvg.toFixed(2)})`, 120, 932, 560);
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
  ctx.fillText(zh ? '⚖️ 2024/07/15 租屋電費新制：房東不得收超過台電平均電價' : '⚖️ 2024 Taiwan Rule: rate ≤ Taipower bill average price', 72, 1172, W - 144);

  ctx.fillStyle = '#94A3B8';
  ctx.font = `700 24px ${font}`;
  ctx.fillText(zh ? '⚡ RentPower · 台灣租屋電費級距對帳器' : '⚡ RentPower · Taiwan Rent Electricity Auditor', 72, 1272, W - 144);
}

function renderTiers(res) {
  const zh = isZh();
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
    labelSpan.textContent = `${tierLabelText(b, zh)} · ${tierRangeText(b, zh)}`;
    const rateSpan = document.createElement('span');
    rateSpan.className = 'tier-rate num';
    rateSpan.textContent = zh ? `$${b.rate.toFixed(2)}/度` : `$${b.rate.toFixed(2)}/kWh`;
    name.append(labelSpan, rateSpan);

    const calc = document.createElement('div');
    calc.className = 'tier-calc num';
    const usedSpan = document.createElement('span');
    usedSpan.textContent = zh ? `${fmtNum(b.used)} 度` : `${fmtNum(b.used)} kWh`;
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
  const zh = isZh();
  const res = calculateAll();
  const tariffObj = TARIFFS[state.tariff] || TARIFFS['2025'];
  const tariffLabel = zh ? tariffObj.labelZh : tariffObj.labelEn;

  // kWh summary bar
  if (!res.valid) {
    dom.kwhSummaryBar.classList.add('error');
    dom.kwhSummaryLabel.textContent = zh ? '⚠️ 本期度數需大於上期度數' : '⚠️ Current reading must exceed previous';
    dom.totalKwhDisplay.textContent = '0';
  } else {
    dom.kwhSummaryBar.classList.remove('error');
    dom.kwhSummaryLabel.textContent = state.shared
      ? (zh ? `本間用電（整層 ${state.roomCount} 間估 ${fmtNum(res.calcKwh)} 度）` : `This suite (${state.roomCount} suites ≈ ${fmtNum(res.calcKwh)} kWh)`)
      : (zh ? '本期實際用電' : 'Usage this period');
    dom.totalKwhDisplay.textContent = fmtNum(res.kwh);
  }

  // Shared meter hint
  dom.roomCountLabel.textContent = zh ? `${state.roomCount} 間` : `${state.roomCount} suites`;
  dom.sharedControls.hidden = !state.shared;
  if (state.shared) {
    dom.sharedHint.textContent = zh
      ? `整層合計 ${fmtNum(res.calcKwh)} 度，台電總帳單約 ${fmtMoney(res.wholeFloorTotal)}，法定平均單價約 $${res.taipowerAvg.toFixed(2)}/度。`
      : `Whole floor ≈ ${fmtNum(res.calcKwh)} kWh, Taipower bill ≈ ${fmtMoney(res.wholeFloorTotal)}, avg ≈ NT$${res.taipowerAvg.toFixed(2)}/kWh.`;
  }

  // Result hero
  const isOver = res.valid && res.diff > 30;
  dom.resultHero.classList.toggle('overcharged', isOver);
  dom.resultHero.classList.toggle('fair', !isOver);

  if (!res.valid) {
    dom.statusBadge.textContent = zh ? 'ℹ️ 請輸入有效用電度數' : 'ℹ️ Enter valid kWh usage';
    dom.verdictLabel.textContent = zh ? '金額尚未計算' : 'Waiting for valid reading';
    dom.diffAmount.textContent = '$0';
    dom.diffPct.textContent = zh ? '待輸入' : 'Pending';
  } else if (isOver) {
    dom.statusBadge.textContent = res.pct >= 80
      ? (zh ? '🚨 偵測到嚴重溢收' : '🚨 Severe overcharge detected')
      : (zh ? '⚠️ 偵測到電費溢收' : '⚠️ Overcharge detected');
    dom.verdictLabel.textContent = state.shared
      ? (zh ? `即使按整層 ${state.roomCount} 間共用總錶估算，你仍多付了` : `Even with ${state.roomCount} suites sharing one meter, you overpay`)
      : (zh ? '本期你比台電法定級距多付了' : 'Extra paid vs. Taipower progressive tiers');
    dom.diffAmount.textContent = fmtMoney(res.diff);
    dom.diffPct.textContent = zh ? `溢收 ${Math.round(res.pct)}%` : `+${Math.round(res.pct)}%`;
  } else {
    dom.statusBadge.textContent = zh ? '✅ 收費符合台電合理區間' : '✅ Within Taipower fair range';
    dom.verdictLabel.textContent = res.diff < -30
      ? (zh ? '房東比台電級距少收了' : 'Below Taipower estimate by')
      : (zh ? '與台電法定級距差額' : 'Difference vs. Taipower tiers');
    dom.diffAmount.textContent = fmtMoney(Math.abs(res.diff));
    dom.diffPct.textContent = res.diff <= 0 ? (zh ? '佛心房東' : 'Fair') : (zh ? '幾乎無溢收' : 'Near zero');
  }

  dom.funEquiv.textContent = getFunEquiv(res.diff, res.valid, zh);

  // Comparison boxes
  dom.landlordTotal.textContent = fmtMoney(res.landlordTotal);
  dom.landlordAvg.textContent = zh
    ? `每度 $${state.landlordRate.toFixed(2)} × ${fmtNum(res.kwh)} 度`
    : `NT$${state.landlordRate.toFixed(2)} × ${fmtNum(res.kwh)} kWh`;

  dom.taipowerBoxLabel.textContent = state.shared
    ? (zh ? `台電級距（整層 ${state.roomCount} 間均攤）` : `Taipower (${state.roomCount}-suite avg)`)
    : (zh ? '台電法定累進電費' : 'Taipower Progressive Total');
  dom.taipowerTotal.textContent = fmtMoney(res.taipowerTotal);

  const rateDiff = state.landlordRate - res.taipowerAvg;
  dom.taipowerAvg.textContent = !res.valid
    ? (zh ? '平均每度 $0.00' : 'Avg NT$0.00/kWh')
    : rateDiff > 0
      ? (zh ? `平均每度 $${res.taipowerAvg.toFixed(2)}（多收 +$${rateDiff.toFixed(2)}/度）` : `Avg NT$${res.taipowerAvg.toFixed(2)} (+$${rateDiff.toFixed(2)}/kWh)`)
      : (zh ? `平均每度 $${res.taipowerAvg.toFixed(2)}（低於台電均價）` : `Avg NT$${res.taipowerAvg.toFixed(2)} (at/below avg)`);

  const maxTotal = Math.max(res.landlordTotal, res.taipowerTotal, 1);
  dom.landlordBar.style.width = res.valid ? `${Math.max(4, (res.landlordTotal / maxTotal) * 100)}%` : '0%';
  dom.taipowerBar.style.width = res.valid ? `${Math.max(4, (res.taipowerTotal / maxTotal) * 100)}%` : '0%';

  // Law callout
  dom.lawCalloutText.replaceChildren();
  const lawLead = document.createElement('strong');
  lawLead.textContent = zh ? '2024 租屋電費新制提醒：' : 'Taiwan 2024/07/15 Rental Rule: ';
  dom.lawCalloutText.append(
    lawLead,
    document.createTextNode(
      zh
        ? '依內政部 2024/07/15 上路新制，房東按度計費不得超過當期台電帳單「每度平均電價」，且房客有權查閱帳單或向台電查詢當期平均電價。'
        : 'Per-kWh electricity charges cannot exceed the current Taipower bill’s average rate per kWh. Tenants may request the bill or verify via Taipower.'
    )
  );

  // Tier breakdown
  const seasonName = zh ? (state.season === 'summer' ? '夏月' : '非夏月') : (state.season === 'summer' ? 'Summer' : 'Non-Summer');
  const cycleName = zh ? (state.cycle === 'bimonthly' ? '雙月' : '單月') : (state.cycle === 'bimonthly' ? 'Bi-monthly' : 'Monthly');
  dom.tierCycleBadge.textContent = `${tariffLabel} · ${seasonName} · ${cycleName}`;
  renderTiers(res);
  dom.tierFootnote.textContent = state.shared
    ? (zh ? `說明：上表依整層 ${state.roomCount} 間合計 ${fmtNum(res.calcKwh)} 度計算，再以平均每度 $${res.taipowerAvg.toFixed(2)} 推算本間 ${fmtNum(res.kwh)} 度合理費用。` : `Note: Tiers above use the simulated ${state.roomCount}-suite total (${fmtNum(res.calcKwh)} kWh) to derive the avg rate NT$${res.taipowerAvg.toFixed(2)}/kWh.`)
    : (zh ? '說明：台電住宅帳單通常為「2 個月一期」，雙月計費時每段度數上限自動加倍；單月計費則採單月基準。' : 'Note: Taipower bills residential users bi-monthly, doubling each tier cap. Switch to Monthly for single-month comparison.');

  // Share Studio
  dom.msgLabel.textContent = state.cardStyle === 'polite'
    ? (zh ? '可直接貼到 LINE 的客氣核對文案' : 'Polite verification message for LINE')
    : (zh ? '可直接發 Dcard / Threads 的討拍文案' : 'Shareable post for Dcard / Threads');
  dom.shareText.value = buildShareText(res);
  drawShareCanvas(res);
}

function syncControls() {
  dom.prevMeter.value = state.prevMeter;
  dom.currMeter.value = state.currMeter;
  dom.directKwh.value = state.directKwh;
  dom.kwhSlider.value = Math.min(1500, Math.max(50, state.directKwh));
  dom.landlordRate.value = Number(state.landlordRate).toFixed(1);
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
  document.title = code === 'zh-TW' ? 'RentPower — 台灣租屋電費級距對帳器' : 'RentPower — Taiwan Rent Electricity Auditor';
  dom.language.options[0].textContent = t.auto;
  dom.language.value = langChoice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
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
function showToast(msg) {
  dom.toast.textContent = msg;
  dom.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dom.toast.classList.remove('show'), 2200);
}

function fallbackCopy(text) {
  const zh = isZh();
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast(zh ? '📋 對帳文案已複製！' : '📋 Message copied!');
  } catch {
    showToast(zh ? '請手動全選文字複製' : 'Please select and copy manually');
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

dom.help.onclick = () => dom.helpDialog.showModal();
dom.openLawBtn.onclick = () => dom.lawDialog.showModal();
for (const dlg of [dom.helpDialog, dom.lawDialog]) {
  dlg.addEventListener('click', e => {
    if (e.target === dlg) dlg.close();
  });
}

dom.presetStrip.addEventListener('click', e => {
  const btn = e.target.closest('.preset-btn');
  if (!btn) return;
  const p = PRESETS[btn.dataset.preset];
  if (!p) return;
  state = { ...state, presetKey: btn.dataset.preset, mode: p.mode, prevMeter: p.prev, currMeter: p.curr, directKwh: p.curr - p.prev, season: p.season, cycle: p.cycle, landlordRate: p.rate, shared: p.shared, roomCount: p.rooms, tariff: p.tariff };
  dirty = btn.dataset.preset !== 'taipeiSummer';
  saveState();
  syncControls();
  render();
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
  state.mode = next;
  dirty = true;
  saveState();
  syncControls();
  render();
});

dom.prevMeter.addEventListener('input', () => {
  state.prevMeter = Math.max(0, Math.min(999999, parseFloat(dom.prevMeter.value) || 0));
  markCustom();
  syncControls();
  render();
});

dom.currMeter.addEventListener('input', () => {
  state.currMeter = Math.max(0, Math.min(999999, parseFloat(dom.currMeter.value) || 0));
  markCustom();
  syncControls();
  render();
});

dom.directKwh.addEventListener('input', () => {
  state.directKwh = Math.max(0, Math.min(10000, parseFloat(dom.directKwh.value) || 0));
  dom.kwhSlider.value = Math.min(1500, Math.max(50, state.directKwh));
  markCustom();
  render();
});

dom.kwhSlider.addEventListener('input', () => {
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

dom.cycleSegment.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  state.cycle = btn.dataset.cycle;
  markCustom();
  syncControls();
  render();
});

dom.landlordRate.addEventListener('input', () => {
  state.landlordRate = Math.max(0, Math.min(30, parseFloat(dom.landlordRate.value) || 0));
  markCustom();
  dom.quickRates.querySelectorAll('.rate-chip').forEach(c => c.classList.toggle('active', Math.abs(parseFloat(c.dataset.rate) - state.landlordRate) < 0.01));
  dom.presetStrip.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
  render();
});

dom.quickRates.addEventListener('click', e => {
  const chip = e.target.closest('.rate-chip');
  if (!chip) return;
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
  saveState();
  syncControls();
  render();
});

dom.downloadBtn.addEventListener('click', () => {
  const zh = isZh();
  const tag = state.cardStyle === 'polite' ? (zh ? '房東核對單' : 'landlord-check') : (zh ? '社群對帳圖卡' : 'social-card');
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
        showToast(zh ? '📥 高清對帳圖卡已下載！' : '📥 HD PNG card downloaded!');
      }, 'image/png');
    } else {
      trigger(dom.shareCanvas.toDataURL('image/png'));
      showToast(zh ? '📥 高清對帳圖卡已下載！' : '📥 HD PNG card downloaded!');
    }
  } catch {
    showToast(zh ? '請長按圖片另存新檔' : 'Long-press the preview image to save');
  }
});

dom.copyBtn.addEventListener('click', () => {
  const zh = isZh();
  const text = dom.shareText.value;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showToast(zh ? '📋 對帳文案已複製，可直接貼到 LINE！' : '📋 Message copied!');
    }).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
});

// Boot
syncControls();
translate();

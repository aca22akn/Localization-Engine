/* =========================================================
   UK Market Localization Engine — Frontend Logic
   ========================================================= */

'use strict';

// ── DOM refs ────────────────────────────────────────────────────────────────

const form            = document.getElementById('analysisForm');
const submitBtn       = document.getElementById('submitBtn');
const formError       = document.getElementById('formError');

const emptyState      = document.getElementById('emptyState');
const loadingState    = document.getElementById('loadingState');
const reportOutput    = document.getElementById('reportOutput');
const errorState      = document.getElementById('errorState');
const errorMessage    = document.getElementById('errorMessage');
const retryBtn        = document.getElementById('retryBtn');
const downloadBtn     = document.getElementById('downloadBtn');

const reportBrandName = document.getElementById('reportBrandName');
const reportMeta      = document.getElementById('reportMeta');
const overallScore    = document.getElementById('overallScore');
const reportVerdict   = document.getElementById('reportVerdict');
const scoreSummary    = document.getElementById('scoreSummary');
const dimensionsContainer = document.getElementById('dimensionsContainer');
const reportDate      = document.getElementById('reportDate');

const steps = [
  document.getElementById('step1'),
  document.getElementById('step2'),
  document.getElementById('step3'),
  document.getElementById('step4'),
];

// ── Dimension metadata ───────────────────────────────────────────────────────

const DIMENSIONS = [
  { id: 'tone',          label: 'Tone & Communication Style',    tag: null },
  { id: 'pricing',       label: 'Pricing & Currency Clarity',    tag: null },
  { id: 'delivery',      label: 'Delivery Information',          tag: null },
  { id: 'social_proof',  label: 'Social Proof & Reviews',        tag: null },
  { id: 'returns',       label: 'Returns & Refund Policy',       tag: 'CRA 2015' },
  { id: 'payment',       label: 'Payment Trust Signals',         tag: null },
  { id: 'after_sale',    label: 'After-Sale Support',            tag: null },
  { id: 'value',         label: 'Value Narrative',               tag: null },
  { id: 'brand_image',   label: 'Overall Brand Image',           tag: null },
];

// ── State ────────────────────────────────────────────────────────────────────

let lastFormData   = null;
let lastReportData = null;
let stepTimer      = null;

// ── Helpers ──────────────────────────────────────────────────────────────────

const reportPanel = document.getElementById('reportPanel');

function showPanel(which) {
  emptyState.hidden   = which !== 'empty';
  loadingState.hidden = which !== 'loading';
  reportOutput.hidden = which !== 'report';
  errorState.hidden   = which !== 'error';
  // Always snap the right panel back to the top so the user never
  // has to scroll to find the new state.
  reportPanel.scrollTop = 0;
}

function scoreClass(score) {
  if (score >= 7) return 'high';
  if (score >= 4) return 'mid';
  return 'low';
}

function scoreColor(score) {
  if (score >= 7) return 'var(--score-high)';
  if (score >= 4) return 'var(--score-mid)';
  return 'var(--score-low)';
}

function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

// ── Loading step animation ───────────────────────────────────────────────────

function startLoadingAnimation(instagramHandle) {
  // step2 (index 1) is "Reviewing Instagram presence" — hide it if no handle provided
  const hasInstagram = !!instagramHandle;
  steps[1].hidden = !hasInstagram;

  const activeSteps = hasInstagram ? steps : steps.filter((_, i) => i !== 1);

  activeSteps.forEach(s => { s.classList.remove('active', 'done'); });
  activeSteps[0].classList.add('active');

  let current = 0;
  stepTimer = setInterval(() => {
    activeSteps[current].classList.remove('active');
    activeSteps[current].classList.add('done');
    current++;
    if (current < activeSteps.length) {
      activeSteps[current].classList.add('active');
    } else {
      clearInterval(stepTimer);
    }
  }, 6000); // advance every 6 s
}

function stopLoadingAnimation() {
  clearInterval(stepTimer);
  steps.forEach(s => { s.classList.remove('active', 'done'); });
}

// ── Copy to clipboard ────────────────────────────────────────────────────────

function copyText(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    const orig = btn.innerHTML;
    btn.textContent = 'Copied!';
    btn.style.background = '#15803d';
    setTimeout(() => {
      btn.innerHTML = orig;
      btn.style.background = '';
    }, 2000);
  });
}

// ── Render report ────────────────────────────────────────────────────────────

function renderReport(data) {
  lastReportData = data;

  // Header
  reportBrandName.textContent = data.brand_name || 'Your Brand';
  reportMeta.textContent      =
    (data.website_url || '') +
    (data.website_url && data.instagram_handle ? '  ·  ' : '') +
    (data.instagram_handle ? '@' + data.instagram_handle : '');

  // Overall score
  const avg = data.overall_score ?? computeAvg(data.dimensions);
  overallScore.textContent = avg.toFixed(1);

  // Colour the overall score
  overallScore.style.color =
    avg >= 7 ? '#7dd3a8' :
    avg >= 4 ? '#fcd34d' : '#f87171';

  // Verdict
  reportVerdict.textContent = data.verdict || '';

  // Score summary mini bars
  scoreSummary.innerHTML = '';
  data.dimensions.forEach((dim, i) => {
    const meta    = DIMENSIONS[i] || { label: dim.label };
    const cls     = scoreClass(dim.score);
    const pct     = clamp((dim.score / 10) * 100, 0, 100);
    const mini    = document.createElement('div');
    mini.className = 'score-mini';
    mini.innerHTML = `
      <div class="score-mini__bar-wrap" title="${meta.label}: ${dim.score}/10">
        <div class="score-mini__bar-fill" style="height:${pct}%; background:${scoreColor(dim.score)}"></div>
      </div>
      <div class="score-mini__num" style="color:${scoreColor(dim.score)}">${dim.score}</div>
      <div class="score-mini__label">${abbreviate(meta.label)}</div>
    `;
    scoreSummary.appendChild(mini);
  });

  // Dimension cards
  dimensionsContainer.innerHTML = '';
  data.dimensions.forEach((dim, i) => {
    const meta  = DIMENSIONS[i] || { label: dim.label, tag: null };
    const cls   = scoreClass(dim.score);
    const card  = buildDimensionCard(dim, meta, i + 1, cls);
    dimensionsContainer.appendChild(card);
  });

  // Date
  reportDate.textContent = new Date().toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric'
  });

  showPanel('report');
}

function abbreviate(label) {
  // Short abbreviation for the mini bar labels
  const map = {
    'Tone & Communication Style':  'Tone',
    'Pricing & Currency Clarity':  'Pricing',
    'Delivery Information':        'Delivery',
    'Social Proof & Reviews':      'Social',
    'Returns & Refund Policy':     'Returns',
    'Payment Trust Signals':       'Payment',
    'After-Sale Support':          'Support',
    'Value Narrative':             'Value',
    'Overall Brand Image':         'Image',
  };
  return map[label] || label.split(' ')[0];
}

function computeAvg(dims) {
  if (!dims || dims.length === 0) return 0;
  return dims.reduce((s, d) => s + (d.score || 0), 0) / dims.length;
}

function buildDimensionCard(dim, meta, num, cls) {
  const card = document.createElement('div');
  card.className = `dimension-card dimension-card--${cls}`;

  // CRA compliance badge (returns dimension only)
  let craBadge = '';
  if (meta.id === 'returns' && dim.cra_compliant !== undefined) {
    craBadge = dim.cra_compliant
      ? `<div class="cra-badge cra-badge--pass">&#10003; CRA 2015 Compliant</div>`
      : `<div class="cra-badge cra-badge--fail">&#10007; Not CRA 2015 Compliant</div>`;
  }

  // Tag chip
  const tagHtml = meta.tag
    ? `<span class="dimension-tag">${meta.tag}</span>`
    : '';

  // Fix copy button
  const fixId = `fix-${num}`;

  card.innerHTML = `
    <div class="dimension-card__header">
      <div class="dimension-card__left">
        <div class="dimension-num">${num}</div>
        <div class="dimension-name">${meta.label}</div>
        ${tagHtml}
      </div>
      <div class="dimension-card__right">
        <div class="score-pill score-pill--${cls}">
          ${dim.score}<span class="score-denom">/10</span>
        </div>
        <svg class="chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
      </div>
    </div>
    <div class="dimension-card__body">
      ${craBadge}
      <div>
        <div class="body-section__label body-section__label--issue">What's wrong</div>
        <div class="issue-text">${escapeHtml(dim.issue || 'No issues found.')}</div>
      </div>
      <div>
        <div class="body-section__label body-section__label--fix">Fixed version</div>
        <div class="fix-box">
          <div class="fix-box__content" id="${fixId}">${escapeHtml(dim.fix || '—')}</div>
          <div class="fix-box__copy">
            <button class="btn-copy" data-fix="${fixId}">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              Copy
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  // Toggle collapse
  const header = card.querySelector('.dimension-card__header');
  header.addEventListener('click', () => {
    card.classList.toggle('open');
  });

  // Copy button
  const copyBtn = card.querySelector('.btn-copy');
  copyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const contentEl = document.getElementById(copyBtn.dataset.fix);
    copyText(contentEl.textContent, copyBtn);
  });

  // Auto-open low-scoring cards
  if (dim.score < 5) card.classList.add('open');

  return card;
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

// ── Download report ──────────────────────────────────────────────────────────

function stripHtml(html) {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent || '';
}

function downloadReport() {
  if (!lastReportData) return;
  const safe = (lastReportData.brand_name || 'brand').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const element = document.getElementById('reportOutput');
  const opt = {
    margin:     10,
    filename:   `uk-report-${safe}.pdf`,
    image:      { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF:      { unit: 'mm', format: 'a4', orientation: 'portrait' },
  };
  html2pdf().set(opt).from(element).save();
}

downloadBtn.addEventListener('click', downloadReport);

// ── API call ─────────────────────────────────────────────────────────────────

async function runAnalysis(websiteUrl, instagramHandle, brandName) {
  const response = await fetch('/api/analyse', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ websiteUrl, instagramHandle, brandName }),
  });

  if (!response.ok) {
    let msg = `Server error (${response.status})`;
    try {
      const err = await response.json();
      msg = err.error || msg;
    } catch (_) { /* ignore */ }
    throw new Error(msg);
  }

  return response.json();
}

// ── Form submission ──────────────────────────────────────────────────────────

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError.hidden = true;

  const websiteUrl      = form.websiteUrl.value.trim();
  const instagramHandle = form.instagramHandle.value.trim().replace(/^@/, '');
  const brandName       = form.brandName.value.trim();

  // Basic validation
  if (!websiteUrl) {
    formError.hidden = false;
    return;
  }

  lastFormData = { websiteUrl, instagramHandle, brandName };

  submitBtn.disabled = true;
  showPanel('loading');
  startLoadingAnimation(instagramHandle);

  try {
    const reportData = await runAnalysis(websiteUrl, instagramHandle, brandName);

    stopLoadingAnimation();
    renderReport(reportData);

  } catch (err) {
    stopLoadingAnimation();
    errorMessage.textContent = err.message || 'An unexpected error occurred. Please try again.';
    showPanel('error');

  } finally {
    submitBtn.disabled = false;
  }
});

// Retry button
retryBtn.addEventListener('click', () => {
  showPanel('empty');
});

// ── Init ─────────────────────────────────────────────────────────────────────

showPanel('empty');

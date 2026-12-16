// Hash Cover Wallet UI — Plain-Language Consumer UX + Progressive Developer Details
// Designed as an approachable reference UX for wallet builders exploring P2MR, SHRINCS, P-521, and Opt-In Tripwires

(function (global) {
  'use strict';

  const C = global.HashCoverCrypto;
  const M = global.HashCoverMeta;
  const R = global.HashCoverRoutes;
  const wallet = new global.HashCoverWallet();

  let savedDevMode = false;
  try {
    savedDevMode = global.localStorage && global.localStorage.getItem('hashcover_dev_mode') === '1';
  } catch (_) {}

  const ui = {
    view: R ? R.getInitialView() : 'overview',
    devMode: savedDevMode, // Default OFF: pure plain-language consumer UX; toggle ON to inspect P2MR/SHRINCS/P-521/vBytes
    // Upgrade wizard state
    upgradeStep: 1,
    upgradeSelectedIds: [],
    upgradeTargetType: 'p2mr-tri',
    upgradeTripwire: 'all-ecc',
    upgradeFeeRate: 6,
    upgradeIncludeProtected: false,
    // Receive builder state
    receiveType: 'p2mr-hybrid-ecc',
    receiveLastPqType: 'p2mr-hybrid-ecc',
    receiveLastStdType: 'p2tr',
    receiveTripwire: 'all-ecc',
    receiveLabel: '',
    receiveDepositBtc: 0.25,
    receivePreviewIndex: null,
    receiveActiveDoorId: 'r1',
    receiveRecipeOpen: false,
    activeReceiveRecord: null,
    // Send state
    sendSelectedUtxoIds: [],
    sendCoinMode: 'auto', // 'auto' | 'manual'
    sendSigningLayout: 'bundled', // 'bundled' | 'per-coin'
    sendSpendPathByUtxo: {}, // { [utxoId]: pathId }
    sendRecipient: '',
    sendAmountBtc: '0.10',
    sendFeeRate: 8,
    sendChangeType: 'p2mr-tri',
    sendChangeTripwire: 'all-ecc',
    // Coins filter
    utxoFilter: 'all',
    // Vault Studio Visual Playground state
    studioLens: 'flow', // Default to Spend Paths ('flow' | 'doors')
    studioSituation: {
      fastCracked: false,
      strongerCracked: false,
      quantumCracked: false,
      tripwireTriggered: false,
      stateLost: false
    },
    studioActiveDoorId: 'd1',
    studioFeeRate: 8,
    studioCoinBtc: 0.1,
    studioPreset: 'hybrid-and', // preset id or 'custom'
    studioRecipeOpen: false,
    studioDoors: [
      { id: 'd1', name: 'Hybrid Everyday Path', locks: ['secp256k1', 'p521'], tripwire: true },
      { id: 'd2', name: 'Quantum Path', locks: ['shrincs'], tripwire: false }
    ]
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // Crisp monochrome currentColor icons (always match button/badge text contrast)
  const ICON_SHIELD = '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>';
  const ICON_WARN = '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
  const ICON_SEND = '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>';
  const ICON_RECV = '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>';
  const ICON_LOCK = '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
  const ICON_COPY = '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const ICON_CHECK = '<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

  function renderCopyAddressBox(address, marginCss = '8px 0 0') {
    return `
      <button type="button" class="addr-copy-box" data-copy-box="${esc(address)}" style="margin:${marginCss};" title="Click anywhere to copy address" aria-label="Copy address">
        <span class="addr-copy-text">${esc(address)}</span>
        <span class="addr-copy-icon">${ICON_COPY}</span>
      </button>
    `;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg, kind = 'success') {
    const container = $('#toast-container');
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3600);
  }

  function copyText(text, label = 'Copied') {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(`${label} copied to clipboard`)).catch(() => showToast(label));
    } else {
      showToast(`${label}: ${M.shortHex(text, 14, 10)}`);
    }
  }

  function formatTimeAgo(ts) {
    const mins = Math.max(1, Math.floor((Date.now() - ts) / 60000));
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 48) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  }

  function getOutputBadgeClass(outputType) {
    switch (outputType) {
      case 'p2mr-hybrid-ecc': return 'badge-emerald';
      case 'p2mr-triple': return 'badge-violet';
      case 'p2mr-tri': return 'badge-emerald';
      case 'p2mr-p521-shrincs': return 'badge-cyan';
      case 'p2mr-secp-shrincs': return 'badge-violet';
      case 'p2mr-pure': return 'badge-emerald';
      case 'p2tr': return 'badge-amber';
      default: return 'badge-slate';
    }
  }

  function typeLabel(outputType) {
    const meta = M.OUTPUT_TYPE_META[outputType];
    return ui.devMode ? meta.devName : meta.userName;
  }

  function typeBadge(outputType) {
    const meta = M.OUTPUT_TYPE_META[outputType];
    return ui.devMode ? meta.devBadge : meta.userBadge;
  }

  function tripwireShort(twId) {
    const tm = M.TRIPWIRE_META[twId || 'none'];
    return ui.devMode ? tm.devShort : tm.userShort;
  }

  // --- Technical Merkle Tree Visualizer (shown in Dev Mode or inside Technical Drawers) ---
  function renderMerkleTreeHtml(outputInfo, threatLevel = wallet.state.threatLevel, tripwire = outputInfo.tripwire || 'none') {
    if (!outputInfo) return '';
    if (!outputInfo.tree) {
      const isTaproot = outputInfo.outputType === 'p2tr';
      const broken = threatLevel !== 'healthy';
      return `
        <div class="merkle-viz">
          <div class="merkle-node ${broken ? 'warn-node' : ''}">
            <div class="option-card-top">
              <strong>${isTaproot ? 'Taproot Key-Path Output (Witness v1)' : 'Native SegWit P2WPKH (Witness v0)'}</strong>
              <span class="badge ${broken ? 'badge-rose' : 'badge-amber'}">${broken ? 'ECC EXPOSED' : 'Single Lock Only'}</span>
            </div>
            <div class="script-code">${isTaproot ? `OP_1 &lt;32B tweaked_secp256k1_key: ${M.shortHex(outputInfo.programHex, 10, 8)}&gt;` : `OP_0 &lt;20B HASH160(secp256k1_pk): ${M.shortHex(outputInfo.programHex, 10, 8)}&gt;`}</div>
          </div>
        </div>
      `;
    }

    const secpBroken = threatLevel === 'secret-attack' || threatLevel === 'secp256k1-broken' || threatLevel === 'all-ecc-broken';
    const secpBrakeFired = threatLevel === 'secp256k1-broken' || threatLevel === 'all-ecc-broken';
    const p521Broken = threatLevel === 'all-ecc-broken';

    const leavesHtml = outputInfo.tree.leaves.map((leaf) => {
      let nodeClass = '';
      let statusBadge = '<span class="badge badge-emerald">Active</span>';
      if (leaf.kind === 'secp256k1') {
        if (secpBrakeFired && (tripwire === 'secp256k1' || tripwire === 'all-ecc')) {
          nodeClass = 'tripped';
          statusBadge = '<span class="badge badge-cyan">TRIPWIRE ACTIVE · OFF</span>';
        } else if (secpBroken) {
          nodeClass = 'warn-node';
          statusBadge = threatLevel === 'secret-attack' && leaf.tripwireGuarded
            ? '<span class="badge badge-rose">EXPOSED (UNTRIPPED)</span>'
            : '<span class="badge badge-rose">EXPOSED</span>';
        } else {
          statusBadge = leaf.tripwireGuarded ? '<span class="badge badge-cyan">Tripwire Enabled</span>' : '<span class="badge badge-slate">Active · 64 B</span>';
        }
      } else if (leaf.kind === 'p521') {
        if (p521Broken && tripwire === 'all-ecc') {
          nodeClass = 'tripped';
          statusBadge = '<span class="badge badge-cyan">TRIPWIRE ACTIVE · OFF</span>';
        } else if (p521Broken) {
          nodeClass = 'warn-node';
          statusBadge = '<span class="badge badge-rose">EXPOSED</span>';
        } else {
          statusBadge = leaf.tripwireGuarded ? '<span class="badge badge-cyan">Tripwire Enabled · 132 B</span>' : '<span class="badge badge-slate">Active · 132 B</span>';
        }
      } else {
        statusBadge = '<span class="badge badge-emerald">Quantum-Proof · SHA-256</span>';
      }

      const friendlyLeafTitle = leaf.kind === 'secp256k1'
        ? (ui.devMode ? 'secp256k1 Leaf (0xc0 · OP_CHECKSIG)' : 'Current ECC (secp256k1)')
        : (leaf.kind === 'p521'
            ? (ui.devMode ? 'P-521 Leaf (0xc0 · OP_CHECKSIG_P521)' : 'Stronger ECC (P-521)')
            : (ui.devMode ? 'SHRINCS Leaf (0xc0 · OP_CHECKSHRINCS)' : 'Quantum-Proof (SHRINCS)'));

      return `
        <div class="merkle-node ${nodeClass}">
          <div class="option-card-top">
            <strong style="font-size:12.5px;">${esc(friendlyLeafTitle)}</strong>
            ${statusBadge}
          </div>
          <div class="script-code">${esc(leaf.scriptAsm)}</div>
        </div>
      `;
    }).join('');

    return `
      <div class="merkle-viz">
        <div class="merkle-node root">
          <div class="option-card-top">
            <strong style="font-size:13px;">P2MR Commitment (Witness v2 · ${outputInfo.hrp}1z…)</strong>
            <span class="badge badge-emerald">No Exposed Key Path</span>
          </div>
          <div class="script-code">Merkle Root: ${esc(outputInfo.merkleRoot)}</div>
        </div>
        <div class="merkle-connector"></div>
        <div class="merkle-leaves-row">${leavesHtml}</div>
      </div>
    `;
  }

  // --- Plain-Language + Optional Dev Trade-Off Table ---
  function renderTradeoffTableHtml(feeRate = 8, inputCount = 1) {
    const baseBytes = 10 + inputCount * 41 + 43 + 43;
    const rows = [
      {
        userName: 'Current ECC',
        devName: 'secp256k1 (64 B)',
        badge: 'badge-slate',
        vbytes: Math.ceil((baseBytes * 4 + 2 + inputCount * (64 + 38 + 65 + 4)) / 4),
        protection: 'Standard today',
        whenUsed: 'Everyday spending while Bitcoin’s current elliptic-curve cryptography is healthy.'
      },
      {
        userName: 'Stronger ECC',
        devName: 'P-521 (132 B · OP_CHECKSIG_P521)',
        badge: 'badge-cyan',
        vbytes: Math.ceil((baseBytes * 4 + 2 + inputCount * (132 + 72 + 65 + 4)) / 4),
        protection: 'Much harder to crack',
        whenUsed: 'Low-fee safety bridge if today’s 256-bit elliptic curve weakens (from classical math advances or early quantum hardware).'
      },
      {
        userName: 'Quantum-Proof Lock',
        devName: 'SHRINCS Stateful (324 B)',
        badge: 'badge-emerald',
        vbytes: Math.ceil((baseBytes * 4 + 2 + inputCount * (324 + 50 + 65 + 4)) / 4),
        protection: 'Fully quantum-proof',
        whenUsed: 'Compact quantum-safe spending using one-time keys tracked on this device.'
      },
      {
        userName: 'Emergency Seed Backup',
        devName: 'SHRINCS Stateless (5,777 B)',
        badge: 'badge-violet',
        vbytes: Math.ceil((baseBytes * 4 + 2 + inputCount * (5777 + 50 + 65 + 4)) / 4),
        protection: 'Fully quantum-proof',
        whenUsed: 'Only needed if you lose your phone and recover from your 12-word phrase.'
      }
    ];

    const baseFee = rows[0].vbytes * feeRate;

    return `
      <div class="table-wrap">
        <table class="spec-table">
          <thead>
            <tr>
              <th>Lock Option</th>
              <th>Est. Network Fee</th>
              <th>Relative Cost</th>
              ${ui.devMode ? '<th>Size (vB)</th>' : ''}
              <th>Why &amp; When You’d Use It</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r) => {
              const feeSats = r.vbytes * feeRate;
              const mult = (feeSats / Math.max(1, baseFee)).toFixed(1);
              return `
                <tr>
                  <td>
                    <span class="badge ${r.badge}">${r.userName}</span>
                    ${ui.devMode ? `<div class="mono text-muted" style="font-size:10.5px;margin-top:3px;">${r.devName}</div>` : ''}
                  </td>
                  <td class="mono"><strong>${M.formatUsd(feeSats)}</strong><div class="text-muted" style="font-size:11px;">${M.formatSats(feeSats)} sats</div></td>
                  <td class="mono">${mult === '1.0' ? '1× (baseline)' : `${mult}×`}</td>
                  ${ui.devMode ? `<td class="mono">${r.vbytes.toLocaleString()} vB</td>` : ''}
                  <td>
                    <div style="font-weight:600;font-size:12px;">${r.protection}</div>
                    <div class="text-muted" style="font-size:11.5px;">${r.whenUsed}</div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // --- Topbar & Nav Sync ---
  function syncChrome() {
    const s = wallet.state;
    const bal = wallet.getBalances();
    const anyLostState = s.shrincsKeys.some((k) => k.stateLost);

    $('#brand-sub-text').textContent = ui.devMode ? 'P2MR · SHRINCS · P-521' : 'Quantum-Ready Bitcoin';
    $('#topbar-block').textContent = `Block #${s.blockHeight.toLocaleString()}`;
    $('#topbar-block').classList.toggle('hidden', !ui.devMode);
    $('#nav-utxo-count').textContent = bal.utxoCount;

    const devToggle = $('#dev-mode-toggle');
    if (devToggle) devToggle.checked = ui.devMode;

    const mobDevBtn = $('#btn-mobile-dev-toggle');
    if (mobDevBtn) {
      mobDevBtn.textContent = ui.devMode ? 'Dev: On' : 'Dev: Off';
      mobDevBtn.classList.toggle('active', ui.devMode);
    }

    [$('#nav-legacy-count'), $('#mtab-legacy-count')].forEach((el) => {
      if (!el) return;
      el.textContent = bal.legacyCount;
      el.classList.toggle('hidden', bal.legacyCount === 0);
    });

    [$('#nav-state-warn'), $('#mtab-state-warn')].forEach((el) => {
      if (!el) return;
      el.classList.toggle('hidden', !anyLostState && s.threatLevel === 'healthy');
    });

    $$('.net-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.network === s.network));
    $$('.threat-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.threat === s.threatLevel));
    $$('.nav-item').forEach((el) => {
      const on = el.dataset.view === ui.view;
      el.classList.toggle('active', on);
      if (on) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });
    $$('.tab-item').forEach((el) => {
      const on = el.dataset.view === ui.view;
      el.classList.toggle('active', on);
      if (on) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });

    const banner = $('#threat-banner');
    if (s.threatLevel === 'healthy') {
      banner.classList.add('hidden');
      banner.classList.remove('amber', 'rose');
    } else {
      const meta = M.THREAT_META[s.threatLevel];
      banner.classList.remove('hidden', 'amber', 'rose');
      const isAmber = s.threatLevel === 'secret-attack' || s.threatLevel === 'secp256k1-broken';
      banner.classList.add(isAmber ? 'amber' : 'rose');
      $('#threat-banner-title').innerHTML = `
        <span class="pulse-dot ${isAmber ? 'amber' : ''}"></span>
        <span>${esc(ui.devMode ? `SIMULATION: ${meta.devLabel}` : meta.userBannerTitle)}</span>
      `;
      $('#threat-banner-desc').textContent = `${ui.devMode ? meta.devDesc : meta.userDesc} — ${bal.exposedCount} coin${bal.exposedCount === 1 ? '' : 's'} (${M.formatBtcTrim(bal.exposedSats)} BTC) at risk.`;
    }
  }

  // --- VIEW 1: HOME (OVERVIEW) ---
  function renderOverview() {
    const s = wallet.state;
    const bal = wallet.getBalances();
    const p2mrPct = bal.total ? (bal.upgradedP2MR / bal.total) * 100 : 100;
    const legacyPct = bal.total ? (bal.legacyTotal / bal.total) * 100 : 0;
    const lostCount = s.shrincsKeys.filter((k) => k.stateLost).length;

    return `
      ${bal.legacyCount > 0 ? `
        <div class="upgrade-cta-banner">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="badge badge-emerald">${ICON_SHIELD} Optional Upgrade</span>
              <strong style="font-size:15.5px;">${M.formatBtcTrim(bal.legacyTotal)} BTC in Standard Bitcoin — Quantum-Ready upgrade available</strong>
            </div>
            <div class="text-muted" style="font-size:13px;margin-top:5px;">
              ${ui.devMode
                ? `Optionally migrate ${bal.legacyCount} standard SegWit/Taproot UTXOs (<code>v0/v1</code>) into Witness v2 <strong>P2MR</strong> (<code>${s.network === 'mainnet' ? 'bc1z' : 'tb1z'}</code>) with secp256k1 + P-521 + SHRINCS and an optional tripwire.`
                : `Standard Bitcoin is secure today—there’s no current evidence of a break in Bitcoin’s cryptography. If you’d like long-term preparedness for future quantum computers or an unexpected classical break of elliptic-curve cryptography, you can optionally upgrade these ${bal.legacyCount} coins while keeping low fees.`}
            </div>
          </div>
          <button class="btn btn-primary" data-nav="upgrade">${ICON_SHIELD} Explore Upgrade →</button>
        </div>
      ` : `
        <div class="callout emerald" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <strong>✓ All of your bitcoin is Quantum-Ready</strong>
            <div class="text-muted" style="font-size:12.5px;">Every coin now includes a quantum-proof backup lock. Try the <strong>Simulate</strong> bar at the top to explore hypothetical future scenarios.</div>
          </div>
          <button class="btn btn-secondary btn-sm" data-nav="lab">Open Safety Lab</button>
        </div>
      `}

      <div class="hero-grid">
        <section class="card balance-card">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div class="balance-eyebrow">Total Balance</div>
              <span class="sim-tag">Interactive Prototype · Local Simulation</span>
            </div>
            <div class="balance-btc">${M.formatBtc(bal.total)}<span class="balance-unit">BTC</span></div>
            <div class="balance-usd">${M.formatUsd(bal.total)} across ${bal.utxoCount} coin${bal.utxoCount === 1 ? '' : 's'}</div>
          </div>

          <div class="balance-breakdown" style="grid-template-columns:repeat(2, 1fr);">
            <div class="breakdown-item">
              <div class="breakdown-label"><span class="legend-swatch" style="background:var(--emerald)"></span>Quantum-Ready</div>
              <div class="breakdown-val text-emerald">${M.formatBtcTrim(bal.upgradedP2MR)} BTC</div>
              <div class="text-muted" style="font-size:11px;">${bal.p2mrCount} upgraded coin${bal.p2mrCount === 1 ? '' : 's'}</div>
            </div>
            <div class="breakdown-item">
              <div class="breakdown-label"><span class="legend-swatch" style="background:#64748b"></span>Standard Bitcoin</div>
              <div class="breakdown-val">${M.formatBtcTrim(bal.legacyTotal)} BTC</div>
              <div class="text-muted" style="font-size:11px;">${bal.legacyCount} standard coin${bal.legacyCount === 1 ? '' : 's'}</div>
            </div>
          </div>

          <div class="action-row">
            <button class="btn btn-primary" data-nav="upgrade">${ICON_SHIELD} Upgrade Coins</button>
            <button class="btn btn-secondary" data-nav="send">${ICON_SEND} Send</button>
            <button class="btn btn-secondary" data-nav="receive">${ICON_RECV} Receive</button>
            <button class="btn btn-ghost" data-nav="utxos">View All Coins</button>
          </div>
        </section>

        <section class="card readiness-card">
          <div>
            <div class="meter-header">
              <div>
                <div class="card-title">Quantum Readiness</div>
                <div class="card-subtitle">Share of your bitcoin upgraded to Quantum-Ready vaults</div>
              </div>
              <div class="meter-pct text-emerald">${bal.upgradedPercent}%</div>
            </div>
            <div class="meter-track" style="margin-top:12px;">
              <div class="meter-seg-safe" style="width:${p2mrPct}%"></div>
              <div class="meter-seg-taproot" style="width:${legacyPct}%"></div>
            </div>
            <div class="meter-legend" style="margin-top:10px;">
              <span class="legend-item"><span class="legend-swatch" style="background:var(--emerald)"></span>Quantum-Ready (${bal.upgradedPercent}%)</span>
              <span class="legend-item"><span class="legend-swatch" style="background:#475569"></span>Standard Bitcoin (${100 - bal.upgradedPercent}%)</span>
            </div>
          </div>

          <div class="callout ${bal.exposedCount > 0 ? 'rose' : 'cyan'}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
              <strong style="font-size:12.5px;">Opt-In Tripwire</strong>
              <span class="badge ${bal.exposedCount > 0 ? 'badge-rose' : 'badge-cyan'}">${M.formatBtcTrim(bal.tripwireGuardedSats)} BTC Opted In</span>
            </div>
            <div class="text-muted" style="font-size:12px;">
              ${bal.exposedCount > 0
                ? `<strong class="text-rose">${bal.exposedCount} coin${bal.exposedCount > 1 ? 's' : ''} (${M.formatBtcTrim(bal.exposedSats)} BTC) at risk</strong> in this hypothetical scenario. Open Safety Lab to compare.`
                : 'A speculative late-stage safety net—only locks off elliptic-curve paths <em>after</em> a flaw is proven or activated on Bitcoin. Try <strong>Secret Attack</strong> vs <strong>Tripwire Triggered</strong> above.'}
            </div>
          </div>

          ${lostCount > 0 ? `
            <div class="callout amber" style="font-size:12px;">
              <strong>${ICON_WARN} ${lostCount} vault${lostCount > 1 ? 's' : ''} restored from seed phrase</strong> — Visit <button class="btn btn-sm btn-ghost" style="padding:2px 6px;min-height:22px;" data-nav="lab">Safety Lab</button> to refresh low-fee protection.
            </div>
          ` : ''}
        </section>
      </div>

      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Recent Activity</h2>
            <div class="card-subtitle">Tap any payment to see which lock was used and why the fee cost what it did</div>
          </div>
          <button class="btn btn-ghost btn-sm" data-nav="send">Compare Fees →</button>
        </div>
        <div class="tx-list">
          ${s.transactions.slice(0, 8).map((tx) => {
            const icon = tx.direction === 'received' ? '↓' : (tx.direction === 'self' ? '⇄' : '↑');
            const sign = tx.direction === 'received' ? '+' : (tx.direction === 'self' ? '' : '-');
            const pathBadge = tx.spendPath === 'shrincs-stateless'
              ? 'badge-violet'
              : (tx.spendPath === 'shrincs-stateful' ? 'badge-emerald' : (tx.spendPath === 'p521' ? 'badge-cyan' : 'badge-slate'));
            const lockName = ui.devMode ? tx.opcodeUsed : (tx.spendPathUserLabel || 'Standard Lock');
            return `
              <div class="tx-row" data-inspect-tx="${esc(tx.txid)}">
                <div class="tx-dir-icon tx-dir-${tx.direction}">${icon}</div>
                <div style="min-width:0;">
                  <div class="tx-title">${esc(tx.label)}</div>
                  <div class="tx-meta">
                    <span>Fee: ${M.formatUsd(tx.feeSats)}</span>
                    ${ui.devMode ? `<span>·</span><span class="mono">${tx.vbytes.toLocaleString()} vB · ${tx.sigBytes.toLocaleString()} B sig</span>` : ''}
                    <span>·</span>
                    <span>${formatTimeAgo(tx.timestamp)}</span>
                  </div>
                </div>
                <div class="tx-badges-col" style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
                  <span class="badge ${pathBadge}">${esc(lockName)}</span>
                </div>
                <div class="tx-amount ${tx.direction === 'received' ? 'text-emerald' : ''}">
                  ${sign}${M.formatBtcTrim(tx.amountSats)} BTC
                  <div class="tx-sub-amount">${M.formatUsd(tx.amountSats)}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  // --- VIEW 2: PROTECT COINS (UPGRADE WIZARD) ---
  function ensureUpgradeSelection() {
    const legacy = wallet.state.utxos.filter((u) => !M.OUTPUT_TYPE_META[u.outputType].isP2MR);
    const validIds = new Set(wallet.state.utxos.map((u) => u.id));
    ui.upgradeSelectedIds = ui.upgradeSelectedIds.filter((id) => validIds.has(id));
    if (ui.upgradeSelectedIds.length === 0) {
      ui.upgradeSelectedIds = (legacy.length ? legacy : wallet.state.utxos.slice(0, 1)).map((u) => u.id);
    }
  }

  function renderUpgradeWizard() {
    ensureUpgradeSelection();
    const s = wallet.state;
    const eligible = ui.upgradeIncludeProtected
      ? s.utxos
      : s.utxos.filter((u) => !M.OUTPUT_TYPE_META[u.outputType].isP2MR);
    const selected = s.utxos.filter((u) => ui.upgradeSelectedIds.includes(u.id));
    const totalSelectedSats = selected.reduce((sum, u) => sum + u.amountSats, 0);

    const previewOut = C.buildOutputAddress({
      network: s.network,
      outputType: ui.upgradeTargetType,
      seedPhrase: s.seedPhrase,
      keyIndex: s.nextKeyIndex,
      tripwire: ui.upgradeTargetType === 'p2mr-pure' ? 'none' : ui.upgradeTripwire
    });

    const est = selected.length
      ? wallet.estimateTransaction({
          utxoIds: ui.upgradeSelectedIds,
          spendPathChoice: s.threatLevel === 'healthy' ? 'secp256k1' : 'shrincs-stateful',
          recipientAddr: previewOut.address,
          amountSats: Math.max(1000, totalSelectedSats - 1000),
          feeRate: ui.upgradeFeeRate
        })
      : null;

    const steps = [
      { n: 1, label: 'Pick Coins' },
      { n: 2, label: 'Vault & Fees' },
      { n: 3, label: 'Opt-In Tripwire' },
      { n: 4, label: 'Confirm Upgrade' }
    ];

    let stepBody = '';

    if (ui.upgradeStep === 1) {
      stepBody = `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Step 1: Which Standard Bitcoin coins would you like to upgrade?</h2>
              <div class="card-subtitle">Upgrading is optional—Standard Bitcoin is secure today. This sends your coins to yourself inside a Quantum-Ready vault.</div>
            </div>
            <label style="display:flex;align-items:center;gap:7px;font-size:12px;color:var(--text-secondary);cursor:pointer;">
              <input type="checkbox" id="chk-include-protected" ${ui.upgradeIncludeProtected ? 'checked' : ''} />
              Also show already-protected coins
            </label>
          </div>

          ${eligible.length === 0 ? `
            <div class="callout emerald">
              <strong>All of your older bitcoin is already protected!</strong>
              <div class="text-muted" style="margin-top:4px;font-size:12.5px;">Check "Also show already-protected coins" above if you want to change a vault’s protection style or Auto-Lock setting.</div>
            </div>
          ` : `
            <div class="utxo-list">
              ${eligible.map((u) => {
                const isSel = ui.upgradeSelectedIds.includes(u.id);
                const evalRes = wallet.evaluateUtxoStatus(u);
                return `
                  <div class="utxo-card selectable ${isSel ? 'selected' : ''} ${evalRes.status === 'exposed' ? 'exposed' : ''}" data-toggle-upgrade-utxo="${esc(u.id)}">
                    <div class="utxo-top">
                      <div>
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                          <input type="checkbox" ${isSel ? 'checked' : ''} tabindex="-1" style="pointer-events:none;accent-color:var(--emerald);" />
                          <strong>${esc(u.label)}</strong>
                          <span class="badge ${evalRes.badgeClass}">${ui.devMode ? evalRes.devBadgeLabel : evalRes.badgeLabel}</span>
                          ${ui.devMode ? `<span class="badge ${getOutputBadgeClass(u.outputType)}">${typeBadge(u.outputType)}</span>` : ''}
                        </div>
                        <div class="text-muted" style="font-size:12px;margin-top:4px;">${esc(ui.devMode ? evalRes.devReason : evalRes.userReason)}</div>
                      </div>
                      <div style="text-align:right;">
                        <div class="mono" style="font-weight:700;font-size:14.5px;">${M.formatBtcTrim(u.amountSats)} BTC</div>
                        <div class="text-muted" style="font-size:11.5px;">${M.formatUsd(u.amountSats)}</div>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}

          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;flex-wrap:wrap;gap:10px;">
            <div class="text-muted" style="font-size:13px;">
              Selected to protect: <strong class="mono text-emerald">${M.formatBtcTrim(totalSelectedSats)} BTC (${M.formatUsd(totalSelectedSats)})</strong>
            </div>
            <button class="btn btn-primary" data-wizard-step="2" ${selected.length === 0 ? 'disabled' : ''}>Next: Choose Protection Style →</button>
          </div>
        </div>
      `;
    } else if (ui.upgradeStep === 2) {
      const targetTypes = ['p2mr-tri', 'p2mr-p521-shrincs', 'p2mr-secp-shrincs', 'p2mr-pure'];
      stepBody = `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Step 2: Choose how to balance low fees vs. maximum protection</h2>
              <div class="card-subtitle">Quantum-proof locks take more room in a Bitcoin block, so they cost slightly more to spend. You can keep cheap locks for today and keep quantum protection underneath.</div>
            </div>
          </div>

          <div class="option-grid">
            ${targetTypes.map((id) => {
              const meta = M.OUTPUT_TYPE_META[id];
              return `
                <button class="option-card ${ui.upgradeTargetType === id ? 'selected' : ''}" data-upgrade-target="${id}">
                  <div class="option-card-top">
                    <span class="option-card-title">${esc(ui.devMode ? meta.devName : meta.userName)}</span>
                    <span class="badge ${getOutputBadgeClass(id)}">${id === 'p2mr-tri' ? 'Recommended' : typeBadge(id)}</span>
                  </div>
                  <div class="option-card-desc">${esc(ui.devMode ? meta.devSummary : meta.userSummary)}</div>
                  <div class="text-emerald" style="font-size:11.5px;font-weight:600;margin-top:4px;">${esc(meta.feeTier)}</div>
                </button>
              `;
            }).join('')}
          </div>

          <div style="margin-top:18px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
              <div>
                <strong style="font-size:13.5px;">What future payments will cost</strong>
                <div class="text-muted" style="font-size:12px;">Slide network busyness to see how fees compare across locks</div>
              </div>
              <div style="display:flex;align-items:center;gap:10px;min-width:210px;">
                <span class="mono" style="font-size:12px;white-space:nowrap;">${ui.upgradeFeeRate < 5 ? 'Quiet' : (ui.upgradeFeeRate < 20 ? 'Normal' : 'Busy')} (${ui.upgradeFeeRate} sat/vB)</span>
                <input type="range" id="upgrade-fee-slider-2" min="1" max="80" value="${ui.upgradeFeeRate}" />
              </div>
            </div>
            ${renderTradeoffTableHtml(ui.upgradeFeeRate, 1)}
          </div>

          <div style="display:flex;justify-content:space-between;margin-top:18px;gap:10px;">
            <button class="btn btn-secondary" data-wizard-step="1">← Back</button>
            <button class="btn btn-primary" data-wizard-step="3">Next: Opt-In Tripwire →</button>
          </div>
        </div>
      `;
    } else if (ui.upgradeStep === 3) {
      const isPure = ui.upgradeTargetType === 'p2mr-pure';
      const hasSecp = ['p2mr-tri', 'p2mr-secp-shrincs'].includes(ui.upgradeTargetType);
      const hasP521 = ['p2mr-tri', 'p2mr-p521-shrincs'].includes(ui.upgradeTargetType);

      stepBody = `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Step 3: Optional Tripwire (What It Buys You — And What It Doesn’t)</h2>
              <div class="card-subtitle">${ui.devMode ? 'Opt-In Tripwire trade-offs: a consensus shutoff only triggers AFTER a compromise is proven on-chain or activated by the network.' : 'If you keep a standard low-fee elliptic-curve lock active for today, you can optionally attach a Tripwire. Be aware: it is a safety net once a flaw goes public, NOT a guarantee against a secret early attacker.'}</div>
            </div>
          </div>

          ${isPure ? `
            <div class="callout emerald">
              <strong>You chose Maximum Quantum Vault — no Tripwire needed!</strong>
              <div class="text-muted" style="margin-top:4px;">Because this vault has zero elliptic-curve locks in it, you never have to wait for a tripwire to fire. Even a hypothetical secret, well-funded first attacker cannot touch these coins.</div>
            </div>
          ` : `
            <div class="option-grid-3">
              ${['all-ecc', 'secp256k1', 'none'].map((twId) => {
                const tm = M.TRIPWIRE_META[twId];
                const disabled = twId === 'secp256k1' && !hasSecp;
                return `
                  <button class="option-card ${ui.upgradeTripwire === twId ? 'selected' : ''} ${disabled ? 'disabled' : ''}" data-upgrade-tripwire="${twId}" ${disabled ? 'disabled' : ''}>
                    <div class="option-card-top">
                      <span class="option-card-title">${esc(ui.devMode ? tm.devTitle : tm.userTitle)}</span>
                      ${twId === 'all-ecc' ? '<span class="badge badge-cyan">Opt-In Safety Net</span>' : (twId === 'none' ? '<span class="badge badge-slate">Manual</span>' : '<span class="badge badge-violet">Staged</span>')}
                    </div>
                    <div class="option-card-desc">${esc(ui.devMode ? tm.devDesc : tm.userDesc)}</div>
                  </button>
                `;
              }).join('')}
            </div>

            <div class="grid-3" style="margin-top:16px;">
              <div class="callout rose">
                <div class="badge badge-rose" style="margin-bottom:6px;">What It Does NOT Guarantee</div>
                <div style="font-size:12.5px;">
                  <strong>A secret, well-funded early attacker:</strong> If someone quietly compromises ${hasSecp ? 'Current ECC' : 'Stronger ECC'} before defenders can prove it on Bitcoin (or before the network activates the tripwire), <strong>the tripwire hasn’t fired yet</strong> and that lock is still open. For savings you want completely insulated, use a <strong>Maximum Quantum Vault</strong>.
                </div>
              </div>
              <div class="callout ${ui.upgradeTripwire === 'none' ? 'amber' : 'cyan'}">
                <div class="badge ${ui.upgradeTripwire === 'none' ? 'badge-amber' : 'badge-cyan'}" style="margin-bottom:6px;">What It DOES Buy You</div>
                <div style="font-size:12.5px;">
                  ${ui.upgradeTripwire === 'none'
                    ? '<strong>You chose No Tripwire:</strong> Even if a flaw ever goes public and Bitcoin activates a tripwire, your elliptic-curve lock stays open until you personally move your coins.'
                    : `<strong>A safety net once a flaw is public:</strong> If a compromise is ever proven or Bitcoin activates the tripwire while your coins sit untouched, your elliptic-curve lock turns off — leaving your ${hasP521 && ui.upgradeTripwire === 'secp256k1' ? '<strong>Stronger</strong> &amp; ' : ''}<strong>Quantum-Proof</strong> backup open for you.`}
                </div>
              </div>
              <div class="callout amber">
                <div class="badge badge-amber" style="margin-bottom:6px;">How a Tripwire Triggers</div>
                <div style="font-size:12.5px;">
                  No single company holds a button. A tripwire only fires if someone publishes mathematical proof on Bitcoin that an elliptic-curve lock is compromised, <em>or</em> Bitcoin users coordinate a network-wide upgrade to trigger it.
                </div>
              </div>
            </div>
          `}

          <div style="display:flex;justify-content:space-between;margin-top:18px;gap:10px;">
            <button class="btn btn-secondary" data-wizard-step="2">← Back</button>
            <button class="btn btn-primary" data-wizard-step="4">Next: Review &amp; Confirm →</button>
          </div>
        </div>
      `;
    } else {
      const feeSats = est ? est.feeSats : 0;
      const outSats = Math.max(0, totalSelectedSats - feeSats);
      stepBody = `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Step 4: Review &amp; Protect Your Bitcoin</h2>
              <div class="card-subtitle">One small network fee today moves your coins into your new quantum-ready vault</div>
            </div>
          </div>

          <div class="kv-grid">
            <div class="kv-item">
              <div class="kv-label">Bitcoin Being Protected</div>
              <div class="kv-val mono">${M.formatBtcTrim(totalSelectedSats)} BTC <span class="text-muted">(${M.formatUsd(totalSelectedSats)})</span></div>
            </div>
            <div class="kv-item">
              <div class="kv-label">Protection Style</div>
              <div class="kv-val text-emerald">${esc(typeLabel(ui.upgradeTargetType))}</div>
            </div>
            <div class="kv-item">
              <div class="kv-label">Opt-In Tripwire</div>
              <div class="kv-val text-cyan">${esc(tripwireShort(ui.upgradeTargetType === 'p2mr-pure' ? 'none' : ui.upgradeTripwire))}</div>
            </div>
            <div class="kv-item">
              <div class="kv-label">One-Time Upgrade Fee</div>
              <div class="kv-val mono">${M.formatUsd(feeSats)} <span class="text-muted">(${M.formatSats(feeSats)} sats${ui.devMode && est ? ` · ${est.vbytes} vB` : ''})</span></div>
            </div>
          </div>

          <div class="form-group" style="margin-top:14px;">
            <label class="form-label">
              <span>Upgrade Speed / Network Fee</span>
              <span class="mono text-emerald">${ui.upgradeFeeRate} sat/vB (${M.formatUsd(feeSats)})</span>
            </label>
            <input type="range" id="upgrade-fee-slider-4" min="1" max="80" value="${ui.upgradeFeeRate}" />
            <div class="text-muted" style="font-size:12px;">Upgrading now is inexpensive because you’re spending your older locks while they still work — and creating a new quantum-ready vault takes almost no extra space.</div>
          </div>

          <details class="tech-drawer" ${ui.devMode ? 'open' : ''}>
            <summary>Under the hood: New Vault Address &amp; Script Tree (Technical Details)</summary>
            <div class="tech-drawer-body">
              ${renderCopyAddressBox(previewOut.address, '0')}
              ${renderMerkleTreeHtml(previewOut, s.threatLevel, ui.upgradeTargetType === 'p2mr-pure' ? 'none' : ui.upgradeTripwire)}
            </div>
          </details>

          <div style="display:flex;justify-content:space-between;gap:10px;margin-top:18px;flex-wrap:wrap;">
            <button class="btn btn-secondary" data-wizard-step="3">← Back</button>
            <button class="btn btn-primary" id="btn-execute-upgrade" ${!est || outSats <= 546 ? 'disabled' : ''}>
              ${ICON_SHIELD} Upgrade ${M.formatBtcTrim(outSats)} BTC to Quantum-Ready
            </button>
          </div>
        </div>
      `;
    }

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Upgrade to Quantum-Ready</h1>
          <p class="page-subtitle">Optionally move Standard Bitcoin coins into a Quantum-Ready vault—keeping low fees today while preparing for future quantum computers or a classical break in elliptic-curve cryptography</p>
        </div>
      </div>

      <div class="wizard-steps">
        ${steps.map((st) => `
          <button class="wizard-step ${ui.upgradeStep === st.n ? 'active' : (ui.upgradeStep > st.n ? 'done' : '')}" data-wizard-step="${st.n}">
            <span class="step-num">${ui.upgradeStep > st.n ? '✓' : st.n}</span>
            <span class="step-label">${st.label}</span>
          </button>
        `).join('')}
      </div>

      ${stepBody}
    `;
  }

  // --- VIEW 3: SEND BITCOIN ---
  function autoSelectSendUtxos(amountSats) {
    const s = wallet.state;
    if (!s.utxos.length) return [];

    const candidates = s.utxos
      .map((u) => {
        const ev = wallet.evaluateUtxoStatus(u);
        const paths = wallet.getAvailableSpendPaths(u);
        const hasSpendable = paths.some((p) => !p.disabled);
        return { u, ev, hasSpendable };
      })
      .filter((x) => x.hasSpendable);

    const pool = candidates.length ? candidates : s.utxos.map((u) => ({ u, ev: wallet.evaluateUtxoStatus(u), hasSpendable: true }));
    const safePool = pool.filter((x) => x.ev.status !== 'exposed');
    const orderedPool = safePool.length ? [...safePool, ...pool.filter((x) => x.ev.status === 'exposed')] : pool;

    const targetWithBuffer = Math.max(1000, amountSats) + 2500;

    // 1. Prefer the smallest single safe coin that covers the payment cleanly
    const singleFit = (safePool.length ? safePool : pool)
      .filter((x) => x.u.amountSats >= targetWithBuffer)
      .sort((a, b) => a.u.amountSats - b.u.amountSats);
    if (singleFit.length) {
      return [singleFit[0].u.id];
    }

    // 2. Otherwise accumulate largest coins until target is covered
    const picked = [];
    let acc = 0;
    const byLargest = [...orderedPool].sort((a, b) => {
      const aSafe = a.ev.status !== 'exposed' ? 1 : 0;
      const bSafe = b.ev.status !== 'exposed' ? 1 : 0;
      if (aSafe !== bSafe) return bSafe - aSafe;
      return b.u.amountSats - a.u.amountSats;
    });
    for (const item of byLargest) {
      picked.push(item.u.id);
      acc += item.u.amountSats;
      if (acc >= targetWithBuffer) break;
    }
    return picked;
  }

  function ensureSendDefaults() {
    const s = wallet.state;
    const validIds = new Set(s.utxos.map((u) => u.id));
    ui.sendSelectedUtxoIds = ui.sendSelectedUtxoIds.filter((id) => validIds.has(id));
    Object.keys(ui.sendSpendPathByUtxo).forEach((id) => {
      if (!validIds.has(id)) delete ui.sendSpendPathByUtxo[id];
    });

    const amountSats = Math.round((parseFloat(ui.sendAmountBtc) || 0) * 1e8);
    if (ui.sendCoinMode === 'auto') {
      ui.sendSelectedUtxoIds = autoSelectSendUtxos(amountSats);
    } else if (ui.sendSelectedUtxoIds.length === 0 && s.utxos.length > 0) {
      ui.sendSelectedUtxoIds = autoSelectSendUtxos(amountSats).slice(0, 1);
    }

    if (!ui.sendRecipient) {
      ui.sendRecipient = C.buildOutputAddress({
        network: s.network,
        outputType: 'p2mr-tri',
        seedPhrase: 'recipient-p2mr-demo',
        keyIndex: 11,
        tripwire: 'all-ecc'
      }).address;
    } else {
      const dec = C.decodeSegwitAddress(ui.sendRecipient);
      if (dec) {
        const expectedHrp = s.network === 'mainnet' ? 'bc' : 'tb';
        if (dec.hrp !== expectedHrp) {
          ui.sendRecipient = C.encodeSegwitAddress(expectedHrp, dec.witnessVersion, dec.program);
        }
      }
    }
  }

  function inputFeeForPath(pathObj, feeRate) {
    const wBytes = pathObj.sigBytes + pathObj.scriptBytes + pathObj.controlBlockBytes + 4;
    const vb = Math.ceil((41 * 4 + wBytes) / 4);
    return { vbytes: vb, feeSats: Math.ceil(vb * feeRate) };
  }

  function buildSendBundles(resolvedPaths) {
    const map = new Map();
    resolvedPaths.forEach((entry) => {
      const isStandardSingle = entry.available.length === 1 && entry.available[0].tier === 'secp256k1';
      const key = isStandardSingle
        ? 'standard-ecc-only'
        : entry.available.map((p) => `${p.id}:${p.disabled ? '0' : '1'}`).join('|');

      if (!map.has(key)) {
        map.set(key, {
          key,
          isStandardSingle,
          entries: [],
          available: entry.available
        });
      }
      map.get(key).entries.push(entry);
    });

    return Array.from(map.values()).map((b) => {
      const totalSats = b.entries.reduce((sum, e) => sum + e.utxo.amountSats, 0);
      const chosenIds = new Set(b.entries.map((e) => e.path.id));
      const isMixed = chosenIds.size > 1;
      const activePathId = isMixed ? null : b.entries[0].path.id;

      let title = '';
      if (b.entries.length === 1) {
        title = b.entries[0].utxo.label;
      } else if (b.isStandardSingle) {
        title = `${b.entries.length} Standard Bitcoin Coins`;
      } else if (b.available.length === 2 && b.available[0].id === 'shrincs-stateful') {
        title = `${b.entries.length} Quantum-Only Vault Coins`;
      } else {
        title = `${b.entries.length} Compatible Quantum-Ready Coins`;
      }

      return {
        ...b,
        title,
        totalSats,
        isMixed,
        activePathId,
        utxoIds: b.entries.map((e) => e.utxo.id)
      };
    });
  }

  function sendPathToneClass(pathId) {
    if (pathId === 'p521') return 'path-cyan';
    if (pathId === 'shrincs-stateless') return 'path-violet';
    return '';
  }

  function sendPathBarColor(pathId) {
    if (pathId === 'shrincs-stateful') return 'var(--emerald)';
    if (pathId === 'shrincs-stateless') return 'var(--violet)';
    if (pathId === 'p521') return 'var(--cyan)';
    return '#94a3b8';
  }

  function renderSendPathSelector(options, activeId, feeRate, targetEntries, attrName, attrTargetValue, showMixedNote = false) {
    // Single-path coins (e.g., Standard Bitcoin SegWit/Taproot) — show one calm status row instead of a fake choice
    if (options.length === 1) {
      const p = options[0];
      const totalFee = targetEntries.reduce((sum, e) => sum + inputFeeForPath(e.available[0], feeRate).feeSats, 0);
      const totalVb = targetEntries.reduce((sum, e) => sum + inputFeeForPath(e.available[0], feeRate).vbytes, 0);
      return `
        <div class="path-fixed-row">
          <div>
            <strong>${esc(ui.devMode ? p.devShortLabel : 'Current ECC')}</strong>
            <span class="text-muted"> · Only Spend Path on ${targetEntries.length === 1 ? 'this coin' : 'these coins'}</span>
            ${p.warning ? `<span class="badge badge-rose" style="margin-left:6px;">Exposed in simulation</span>` : ''}
          </div>
          <span class="mono" style="font-weight:600;color:#cbd5e1;">
            +${M.formatUsd(totalFee)}${ui.devMode ? ` (${totalVb} vB)` : ''}
          </span>
        </div>
      `;
    }

    return `
      ${showMixedNote ? `<div class="text-muted" style="font-size:11.5px;">Coins in this bundle currently use different paths — click any path below to apply it to all ${targetEntries.length} coins together.</div>` : ''}
      <div class="path-pill-grid">
        ${options.map((p) => {
          const sel = activeId === p.id && !p.disabled;
          const totalFee = targetEntries.reduce((sum, e) => {
            const match = e.available.find((ap) => ap.id === p.id) || p;
            return sum + inputFeeForPath(match, feeRate).feeSats;
          }, 0);
          const totalVb = targetEntries.reduce((sum, e) => {
            const match = e.available.find((ap) => ap.id === p.id) || p;
            return sum + inputFeeForPath(match, feeRate).vbytes;
          }, 0);

          let subLine = '';
          if (p.disabled) {
            subLine = p.id === 'shrincs-stateful' ? 'Device state lost' : 'Off via Tripwire';
          } else if (p.warning) {
            subLine = 'Exposed in simulation';
          } else if (ui.devMode) {
            subLine = `${totalVb} vB · ${p.sigBytes.toLocaleString()} B sig`;
          } else if (p.id === 'secp256k1') {
            subLine = 'Lowest everyday fee';
          } else if (p.id === 'p521') {
            subLine = '521-bit curve · small bump';
          } else if (p.id === 'shrincs-stateful') {
            subLine = 'Compact device key';
          } else if (p.id === 'shrincs-stateless') {
            subLine = 'Seed-only fallback · larger fee';
          }

          return `
            <button
              type="button"
              class="path-pill ${sel ? 'selected' : ''} ${sendPathToneClass(p.id)} ${p.disabled ? 'disabled' : ''}"
              ${attrName}="${esc(attrTargetValue)}"
              data-path-id="${esc(p.id)}"
              ${p.disabled ? 'disabled' : ''}
            >
              <div class="path-pill-top">
                <span class="path-pill-name">${sel ? '✓ ' : ''}${esc(ui.devMode ? p.devShortLabel : p.shortLabel)}</span>
                <span class="path-pill-fee" style="${p.disabled ? 'color:#fca5a5;' : (p.id === 'shrincs-stateless' ? 'color:#c4b5fd;' : '')}">
                  ${p.disabled ? 'OFF' : `+${M.formatUsd(totalFee)}`}
                </span>
              </div>
              <div class="path-pill-sub">${esc(subLine)}</div>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderSendView() {
    ensureSendDefaults();
    const s = wallet.state;
    const amountSats = Math.round((parseFloat(ui.sendAmountBtc) || 0) * 1e8);
    const est = ui.sendSelectedUtxoIds.length
      ? wallet.estimateTransaction({
          utxoIds: ui.sendSelectedUtxoIds,
          spendPathChoice: 'auto',
          spendPathByUtxo: ui.sendSpendPathByUtxo,
          recipientAddr: ui.sendRecipient,
          amountSats,
          feeRate: ui.sendFeeRate,
          changeType: ui.sendChangeType,
          changeTripwire: ui.sendChangeTripwire
        })
      : null;

    const addrInfo = C.classifyAddress(ui.sendRecipient);
    const friendlyAddrBadge = !addrInfo.valid
      ? 'Invalid Address'
      : (addrInfo.witnessVersion === 2
          ? (ui.devMode ? 'P2MR (Witness v2)' : 'Quantum-Ready Address')
          : (ui.devMode ? addrInfo.label : 'Standard Bitcoin Address'));

    const bundles = est ? buildSendBundles(est.resolvedPaths) : [];
    const totalSelectedSats = est ? est.totalIn : 0;
    const canSplitPerCoin = est && est.resolvedPaths.length > 1;
    const effectiveLayout = canSplitPerCoin ? ui.sendSigningLayout : 'per-coin';
    const feePctOfSend = est && amountSats > 0 ? (est.feeSats / amountSats) * 100 : 0;

    let blockerMsg = '';
    if (!addrInfo.valid) {
      blockerMsg = 'Enter a valid Bitcoin address to send.';
    } else if (!est || est.selected.length === 0) {
      blockerMsg = 'Select at least one coin to spend from.';
    } else if (est.anyDisabled) {
      blockerMsg = 'One of your selected coins has no active Spend Path in this simulation.';
    } else if (amountSats <= 546) {
      blockerMsg = 'Enter a send amount above dust (0.00001 BTC).';
    } else if (!est.sufficient) {
      blockerMsg = `Selected coins total ${M.formatBtcTrim(est.totalIn)} BTC — switch to Manual coin selection or lower the amount to cover ${M.formatBtcTrim(amountSats)} BTC + fee.`;
    }

    const maxBarFee = est
      ? Math.max(est.overheadFeeSats, ...est.resolvedPaths.map((r) => r.inputFeeSats), 1)
      : 1;

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Send Bitcoin</h1>
          <p class="page-subtitle">Enter who you’re paying, pick your coins, and choose which Spend Path unlocks each coin</p>
        </div>
      </div>

      <div class="send-layout">
        <!-- Left Column: Clean 3-Step Flow -->
        <div class="send-steps-col">
          <!-- Step 1: Payment Details -->
          <section class="card">
            <div class="send-step-head">
              <h2 class="send-step-title">
                <span class="studio-step-num">1</span>
                <span>Payment Details</span>
              </h2>
              <span class="badge ${addrInfo.valid ? (addrInfo.witnessVersion === 2 ? 'badge-emerald' : 'badge-slate') : 'badge-rose'}">
                ${esc(friendlyAddrBadge)}
              </span>
            </div>

            <div class="form-group">
              <div class="form-label">
                <span>Recipient Address</span>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-ghost btn-sm" style="padding:2px 8px;min-height:22px;font-size:11px;" data-preset-recipient="p2mr">Sample Quantum-Ready</button>
                  <button type="button" class="btn btn-ghost btn-sm" style="padding:2px 8px;min-height:22px;font-size:11px;" data-preset-recipient="p2tr">Sample Standard</button>
                </div>
              </div>
              <input type="text" id="send-recipient" class="input mono" value="${esc(ui.sendRecipient)}" placeholder="Paste Bitcoin address (bc1z… / tb1z… / bc1p… / bc1q…)" />
            </div>

            <div class="grid-2" style="gap:14px;">
              <div class="form-group" style="margin-bottom:0;">
                <div class="form-label">
                  <span>Amount (BTC) <span class="mono text-muted" style="font-weight:400;">≈ ${M.formatUsd(amountSats)}</span></span>
                  <button type="button" class="btn btn-ghost btn-sm" id="btn-send-max" style="padding:1px 7px;min-height:22px;font-size:11px;">Send Max</button>
                </div>
                <input type="number" step="0.001" min="0.00001" id="send-amount" class="input mono" value="${esc(ui.sendAmountBtc)}" />
              </div>

              <div class="form-group" style="margin-bottom:0;">
                <div class="form-label">
                  <span>Fee Rate</span>
                  <span class="mono text-emerald">${ui.sendFeeRate} sat/vB</span>
                </div>
                <div class="fee-preset-row">
                  ${[
                    { label: 'Slow · 2', val: 2 },
                    { label: 'Normal · 8', val: 8 },
                    { label: 'Fast · 25', val: 25 }
                  ].map((fp) => `
                    <button type="button" class="fee-preset-btn ${ui.sendFeeRate === fp.val ? 'active' : ''}" data-send-fee-preset="${fp.val}">${fp.label}</button>
                  `).join('')}
                </div>
                <input type="range" id="send-fee-slider" min="1" max="100" value="${ui.sendFeeRate}" />
              </div>
            </div>
          </section>

          <!-- Step 2: Coins to Spend -->
          <section class="card">
            <div class="send-step-head">
              <div>
                <h2 class="send-step-title">
                  <span class="studio-step-num">2</span>
                  <span>Coins to Spend</span>
                </h2>
                <div class="text-muted" style="font-size:12px;margin-top:3px;">
                  ${ui.sendSelectedUtxoIds.length} coin${ui.sendSelectedUtxoIds.length === 1 ? '' : 's'} selected · <span class="mono text-emerald">${M.formatBtcTrim(totalSelectedSats)} BTC</span> available
                </div>
              </div>
              <div class="seg-switch" role="group" aria-label="Coin selection mode">
                <button type="button" class="seg-switch-btn ${ui.sendCoinMode === 'auto' ? 'active' : ''}" data-send-coin-mode="auto">Auto-select</button>
                <button type="button" class="seg-switch-btn ${ui.sendCoinMode === 'manual' ? 'active' : ''}" data-send-coin-mode="manual">Choose manually</button>
              </div>
            </div>

            ${ui.sendCoinMode === 'auto' ? `
              <div class="auto-coin-strip">
                ${(est ? est.selected : []).map((u) => {
                  const ev = wallet.evaluateUtxoStatus(u);
                  return `
                    <div class="auto-coin-chip">
                      <strong>${esc(u.label)}</strong>
                      <span class="badge ${ev.badgeClass}">${esc(ui.devMode ? typeBadge(u.outputType) : ev.badgeLabel)}</span>
                      <span class="mono" style="font-weight:700;">${M.formatBtcTrim(u.amountSats)} BTC</span>
                    </div>
                  `;
                }).join('')}
              </div>
              <div class="text-muted" style="font-size:11.5px;margin-top:10px;">
                Wallet picked the cleanest coin${ui.sendSelectedUtxoIds.length === 1 ? '' : 's'} to cover ${M.formatBtcTrim(amountSats)} BTC. Switch to <strong>Choose manually</strong> to combine multiple coins and see how Spend Paths bundle together.
              </div>
            ` : `
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
                <button type="button" class="btn btn-ghost btn-sm" data-send-quick-coins="auto">Auto-pick for amount</button>
                <button type="button" class="btn btn-ghost btn-sm" data-send-quick-coins="legacy">Select Standard Bitcoin coins</button>
                <button type="button" class="btn btn-ghost btn-sm" data-send-quick-coins="all">Select all coins</button>
              </div>
              <div class="utxo-list" style="max-height:250px;overflow-y:auto;padding-right:2px;">
                ${s.utxos.map((u) => {
                  const isSel = ui.sendSelectedUtxoIds.includes(u.id);
                  const evalRes = wallet.evaluateUtxoStatus(u);
                  const paths = wallet.getAvailableSpendPaths(u);
                  const pathCountLabel = paths.length === 1 ? '1 path' : `${paths.length} paths`;
                  return `
                    <div class="utxo-card selectable ${isSel ? 'selected' : ''} ${evalRes.status === 'exposed' ? 'exposed' : ''}" style="padding:10px 12px;" data-toggle-send-utxo="${esc(u.id)}">
                      <div class="utxo-top">
                        <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                          <input type="checkbox" ${isSel ? 'checked' : ''} tabindex="-1" style="pointer-events:none;accent-color:var(--emerald);" />
                          <strong style="font-size:13px;">${esc(u.label)}</strong>
                          <span class="badge ${evalRes.badgeClass}">${esc(ui.devMode ? typeBadge(u.outputType) : evalRes.badgeLabel)}</span>
                          <span class="text-muted mono" style="font-size:11px;">${pathCountLabel}</span>
                        </div>
                        <span class="mono" style="font-weight:700;">${M.formatBtcTrim(u.amountSats)} BTC</span>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </section>

          <!-- Step 3: Spend Paths (How Each Coin Unlocks) -->
          <section class="card">
            <div class="send-step-head">
              <div>
                <h2 class="send-step-title">
                  <span class="studio-step-num">3</span>
                  <span>Choose Spend Path</span>
                </h2>
                <div class="text-muted" style="font-size:12px;margin-top:3px;">
                  Decide which Spend Path unlocks each coin. Compatible coins bundle into one choice — or split to pick per coin.
                </div>
              </div>
              ${canSplitPerCoin ? `
                <div class="seg-switch" role="group" aria-label="Spend path layout">
                  <button type="button" class="seg-switch-btn ${ui.sendSigningLayout === 'bundled' ? 'active' : ''}" data-send-signing-layout="bundled">Bundled</button>
                  <button type="button" class="seg-switch-btn ${ui.sendSigningLayout === 'per-coin' ? 'active' : ''}" data-send-signing-layout="per-coin">Per Coin (${est.resolvedPaths.length})</button>
                </div>
              ` : ''}
            </div>

            ${est ? `
              <div class="send-bundle-list">
                ${effectiveLayout === 'bundled'
                  ? bundles.map((b) => `
                      <div class="send-bundle-card">
                        <div class="send-bundle-head">
                          <div>
                            <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                              <strong style="font-size:13.5px;">${esc(b.title)}</strong>
                              ${b.entries.length > 1 ? `<span class="badge badge-slate">Bundled · ${b.entries.length} inputs</span>` : ''}
                              ${b.isMixed ? `<span class="badge badge-amber">Mixed paths</span>` : ''}
                            </div>
                            ${b.entries.length > 1 ? `
                              <div class="send-bundle-coins">
                                ${b.entries.map((e) => `${esc(e.utxo.label)} (${M.formatBtcTrim(e.utxo.amountSats)} BTC)`).join(' · ')}
                              </div>
                            ` : ''}
                          </div>
                          <div style="display:flex;align-items:center;gap:8px;">
                            <span class="mono" style="font-weight:700;font-size:13px;">${M.formatBtcTrim(b.totalSats)} BTC</span>
                            ${b.entries.length > 1 ? `<button type="button" class="btn btn-ghost btn-sm" style="padding:2px 8px;min-height:22px;font-size:11px;" data-send-signing-layout="per-coin">Split</button>` : ''}
                          </div>
                        </div>
                        ${renderSendPathSelector(b.available, b.activePathId, ui.sendFeeRate, b.entries, 'data-send-bundle-utxos', b.utxoIds.join(','), b.isMixed)}
                      </div>
                    `).join('')
                  : est.resolvedPaths.map((entry) => {
                      const ev = wallet.evaluateUtxoStatus(entry.utxo);
                      return `
                        <div class="send-bundle-card">
                          <div class="send-bundle-head">
                            <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                              <strong style="font-size:13.5px;">${esc(entry.utxo.label)}</strong>
                              <span class="badge ${ev.badgeClass}">${esc(ui.devMode ? typeBadge(entry.utxo.outputType) : ev.badgeLabel)}</span>
                            </div>
                            <span class="mono" style="font-weight:700;font-size:13px;">${M.formatBtcTrim(entry.utxo.amountSats)} BTC</span>
                          </div>
                          ${renderSendPathSelector(entry.available, entry.path.id, ui.sendFeeRate, [entry], 'data-send-coin-utxo', entry.utxo.id, false)}
                        </div>
                      `;
                    }).join('')}
              </div>
            ` : '<div class="callout">Select at least one coin above to choose how it unlocks.</div>'}
          </section>
        </div>

        <!-- Right Column: Sticky Live Summary & Per-Input Fee Breakdown -->
        <aside class="send-summary-col">
          <div class="card">
            <div class="summary-hero">
              <div>
                <div class="text-muted" style="font-size:11.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">You’re Sending</div>
                <div class="summary-amount-btc">${M.formatBtcTrim(amountSats)} BTC</div>
              </div>
              <div class="mono text-muted" style="font-size:13px;">${M.formatUsd(amountSats)}</div>
            </div>

            <div class="summary-rows">
              <div class="summary-row">
                <span class="summary-row-label">To</span>
                <span class="summary-row-val mono" style="font-size:12px;">${esc(M.shortHex(ui.sendRecipient || '—', 10, 8))}</span>
              </div>
              <div class="summary-row">
                <span class="summary-row-label">Coins Used</span>
                <span class="summary-row-val mono">${est ? `${est.selected.length} (${M.formatBtcTrim(est.totalIn)} BTC)` : '0'}</span>
              </div>
              <div class="summary-row">
                <span class="summary-row-label">Network Fee</span>
                <span class="summary-row-val mono ${feePctOfSend >= 10 ? 'text-amber' : 'text-emerald'}">
                  ${est ? `${M.formatUsd(est.feeSats)} <span class="text-muted" style="font-weight:400;">(${M.formatSats(est.feeSats)} sats${ui.devMode ? ` · ${est.vbytes} vB` : ''})</span>` : '—'}
                </span>
              </div>
              <div class="summary-row">
                <span class="summary-row-label">Change Back</span>
                <span class="summary-row-val mono">
                  ${est ? (est.hasChange ? `${M.formatBtcTrim(est.changeSats)} BTC <span class="badge badge-emerald" style="margin-left:4px;font-size:10px;">Quantum-Ready</span>` : 'Full Coin (No Change)') : '—'}
                </span>
              </div>
            </div>

            ${blockerMsg ? `<div class="callout rose" style="font-size:12px;margin-bottom:12px;">${esc(blockerMsg)}</div>` : ''}

            <button type="button" class="btn btn-primary full-width" id="btn-broadcast-tx" ${blockerMsg ? 'disabled' : ''}>
              ${ICON_SEND} Send ${M.formatBtcTrim(amountSats)} BTC ${est ? `(Fee: ${M.formatUsd(est.feeSats)})` : ''}
            </button>
          </div>

          ${est ? `
            <div class="card">
              <div class="card-header" style="margin-bottom:12px;">
                <div>
                  <h2 class="card-title" style="font-size:14.5px;">Signing Fee Breakdown</h2>
                  <div class="card-subtitle">Each coin’s Spend Path adds its own signature cost</div>
                </div>
              </div>

              <div class="weight-bar-group">
                <div class="weight-row">
                  <div class="weight-row-top">
                    <span style="color:var(--text-secondary);">Base Tx &amp; Outputs</span>
                    <span class="mono">
                      <strong>${M.formatUsd(est.overheadFeeSats)}</strong>
                      ${ui.devMode ? `<span class="text-muted"> (${est.overheadVbytes} vB)</span>` : ''}
                    </span>
                  </div>
                  <div class="weight-bar-track">
                    <div class="weight-bar-fill" style="width:${Math.max(8, (est.overheadFeeSats / maxBarFee) * 100)}%;background:#64748b;"></div>
                  </div>
                </div>

                ${est.resolvedPaths.map((r) => {
                  const pct = Math.min(100, Math.max(8, (r.inputFeeSats / maxBarFee) * 100));
                  const barCol = sendPathBarColor(r.path.id);
                  return `
                    <div class="weight-row">
                      <div class="weight-row-top">
                        <span style="color:var(--text-primary);font-weight:600;">
                          ${esc(r.utxo.label)}
                          <span class="text-muted" style="font-weight:400;"> · ${esc(ui.devMode ? r.path.devShortLabel : r.path.shortLabel)}</span>
                        </span>
                        <span class="mono">
                          <strong>${M.formatUsd(r.inputFeeSats)}</strong>
                          ${ui.devMode ? `<span class="text-muted"> (${r.inputVbytes} vB)</span>` : ''}
                        </span>
                      </div>
                      <div class="weight-bar-track">
                        <div class="weight-bar-fill" style="width:${pct}%;background:${barCol};"></div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>

              <details class="tech-drawer" style="margin-top:14px;" ${ui.devMode ? 'open' : ''}>
                <summary>Transaction Weight &amp; Witness Details</summary>
                <div class="tech-drawer-body" style="font-size:12px;">
                  <div class="weight-row-top">
                    <span>Base Tx: <strong class="mono">${est.baseBytes} vB</strong></span>
                    <span>Witness (÷4): <strong class="mono text-emerald">${Math.ceil(est.witnessBytes / 4)} vB</strong></span>
                  </div>
                  <div class="text-muted mono" style="font-size:11px;">
                    Total: ${est.vbytes} vB (${est.weight.toLocaleString()} WU) · Raw witness: ${est.witnessBytes.toLocaleString()} B
                  </div>
                  <div class="stacked-bar">
                    <div style="width:${Math.max(8, (est.baseBytes / est.vbytes) * 100)}%;background:#64748b;"></div>
                    <div style="width:${Math.max(4, ((est.vbytes - est.baseBytes) / est.vbytes) * 100)}%;background:var(--emerald);"></div>
                  </div>
                </div>
              </details>
            </div>
          ` : ''}
        </aside>
      </div>
    `;
  }

  // --- VIEW 4: RECEIVE ---
  function buildReceivePreviewDoors(outputType, tripwire) {
    const twArmed = tripwire !== 'none';
    const twSecp = tripwire === 'secp256k1' || tripwire === 'all-ecc';
    const twP521 = tripwire === 'all-ecc';
    if (outputType === 'p2mr-hybrid-ecc') {
      return [
        { id: 'r1', name: 'Hybrid ECC Path', locks: ['secp256k1', 'p521'], tripwire: twArmed },
        { id: 'r2', name: 'Quantum Path', locks: ['shrincs'], tripwire: false }
      ];
    }
    if (outputType === 'p2mr-p521-shrincs') {
      return [
        { id: 'r1', name: 'Stronger ECC Path', locks: ['p521'], tripwire: twP521 },
        { id: 'r2', name: 'Quantum Path', locks: ['shrincs'], tripwire: false }
      ];
    }
    if (outputType === 'p2mr-triple') {
      return [
        { id: 'r1', name: 'Triple-Bagged Hybrid Path', locks: ['secp256k1', 'p521', 'shrincs'], tripwire: false }
      ];
    }
    if (outputType === 'p2mr-pure') {
      return [
        { id: 'r1', name: 'Quantum Path', locks: ['shrincs'], tripwire: false }
      ];
    }
    if (outputType === 'p2mr-tri') {
      return [
        { id: 'r1', name: 'Current ECC Path', locks: ['secp256k1'], tripwire: twSecp },
        { id: 'r2', name: 'Stronger ECC Path', locks: ['p521'], tripwire: twP521 },
        { id: 'r3', name: 'Quantum Path', locks: ['shrincs'], tripwire: false }
      ];
    }
    if (outputType === 'p2mr-secp-shrincs') {
      return [
        { id: 'r1', name: 'Current ECC Path', locks: ['secp256k1'], tripwire: twSecp },
        { id: 'r2', name: 'Quantum Path', locks: ['shrincs'], tripwire: false }
      ];
    }
    return [
      { id: 'r1', name: outputType === 'p2tr' ? 'Taproot Key Path' : 'Native SegWit Path', locks: ['secp256k1'], tripwire: false }
    ];
  }

  function getReceiveVaultInfo(outputType, tripwire) {
    const hasTwArmed = tripwire !== 'none';
    const hasTwSecp = tripwire === 'secp256k1' || tripwire === 'all-ecc';
    const hasTwP521 = tripwire === 'all-ecc';
    if (outputType === 'p2mr-hybrid-ecc') {
      return {
        paths: [
          { label: hasTwArmed ? 'Hybrid ECC (Current + Stronger) · Tripwire' : 'Hybrid ECC (Current + Stronger)', tone: hasTwArmed ? 'cyan' : '' },
          { label: 'Quantum Path (Stateful / Stateless)', tone: 'pq' }
        ],
        costNote: 'Path 1 signs Current ECC + Stronger ECC together (~$1.79 at 8 sat/vB); Quantum Path is ~$1.92 (Stateful).'
      };
    }
    if (outputType === 'p2mr-p521-shrincs') {
      return {
        paths: [
          { label: hasTwP521 ? 'Stronger ECC · Tripwire' : 'Stronger ECC', tone: hasTwP521 ? 'cyan' : '' },
          { label: 'Quantum Path (Stateful / Stateless)', tone: 'pq' }
        ],
        costNote: 'Skips Current ECC completely. Everyday Stronger ECC spends are ~$1.59; Quantum Path is ~$1.92 (Stateful).'
      };
    }
    if (outputType === 'p2mr-triple') {
      return {
        paths: [
          { label: 'Current ECC + Stronger ECC + Quantum-Proof (ALL 3)', tone: 'pq' },
          { label: 'Zero Tripwire Needed', tone: 'pq' }
        ],
        costNote: 'Requires all 3 locks together on every spend—survives any 1 or 2 cryptographic schemes breaking (ECC or Quantum).'
      };
    }
    if (outputType === 'p2mr-pure') {
      return {
        paths: [
          { label: 'Quantum Path Only (No ECC)', tone: 'pq' },
          { label: 'Zero Tripwire Needed', tone: 'pq' }
        ],
        costNote: 'Zero elliptic-curve attack surface—even against a secret early break. Spends are ~$1.60 (Stateful).'
      };
    }
    if (outputType === 'p2mr-tri') {
      return {
        paths: [
          { label: hasTwSecp ? 'Current ECC · Tripwire' : 'Current ECC', tone: hasTwSecp ? 'cyan' : '' },
          { label: hasTwP521 ? 'Stronger ECC · Tripwire' : 'Stronger ECC', tone: hasTwP521 ? 'cyan' : '' },
          { label: 'Quantum Path (Stateful / Stateless)', tone: 'pq' }
        ],
        costNote: 'Everyday spends stay low (~$0.90 at 8 sat/vB); Quantum Path fallback is ~$1.92.'
      };
    }
    if (outputType === 'p2mr-secp-shrincs') {
      return {
        paths: [
          { label: hasTwSecp ? 'Current ECC · Tripwire' : 'Current ECC', tone: hasTwSecp ? 'cyan' : '' },
          { label: 'Quantum Path (Stateful / Stateless)', tone: 'pq' }
        ],
        costNote: 'Minimal 2-path HashCover vault: low-fee Current ECC today + Quantum Path backup.'
      };
    }
    if (outputType === 'p2tr') {
      return {
        paths: [{ label: 'Current ECC Only (Taproot)', tone: '' }],
        costNote: 'Modern Standard Bitcoin address accepted by most wallets & exchanges. Upgradeable to Quantum-Ready anytime.'
      };
    }
    return {
      paths: [{ label: 'Current ECC Only (Native SegWit)', tone: '' }],
      costNote: 'Widest compatibility with every legacy wallet and exchange. Upgradeable to Quantum-Ready anytime.'
    };
  }

  function renderReceiveView() {
    const s = wallet.state;
    const hrp = s.network === 'mainnet' ? 'bc' : 'tb';
    const isP2MR = M.OUTPUT_TYPE_META[ui.receiveType].isP2MR;
    const showTripwire = isP2MR && ui.receiveType !== 'p2mr-pure' && ui.receiveType !== 'p2mr-triple';
    const effectiveTripwire = showTripwire ? ui.receiveTripwire : 'none';

    if (ui.receivePreviewIndex === null) {
      ui.receivePreviewIndex = s.generatedAddresses.length > 0 ? s.generatedAddresses[0].keyIndex : s.nextKeyIndex;
    }

    // Check if an already-saved address record matches the exact current live settings
    const matchingRecord = s.generatedAddresses.find(
      (a) =>
        a.keyIndex === ui.receivePreviewIndex &&
        a.outputType === ui.receiveType &&
        (a.tripwire || 'none') === effectiveTripwire
    ) || null;

    const previewOut = matchingRecord
      ? matchingRecord.outputInfo
      : C.buildOutputAddress({
          network: s.network,
          outputType: ui.receiveType,
          seedPhrase: s.seedPhrase,
          keyIndex: ui.receivePreviewIndex,
          tripwire: effectiveTripwire
        });

    const displayTitle = ui.receiveLabel.trim()
      || (matchingRecord ? matchingRecord.label : M.OUTPUT_TYPE_META[ui.receiveType].userName);

    const vaultInfo = getReceiveVaultInfo(ui.receiveType, effectiveTripwire);
    const pqOptions = [
      {
        id: 'p2mr-hybrid-ecc',
        title: ui.devMode ? 'Hybrid ECC + Quantum ((secp256k1 ∧ P-521) ∨ SHRINCS)' : 'Hybrid ECC + Quantum',
        badge: 'Recommended',
        badgeCls: 'badge-emerald',
        desc: 'Path 1 requires BOTH Current ECC (secp256k1) & Stronger ECC (P-521) together; Path 2 is a Quantum Path fallback.'
      },
      {
        id: 'p2mr-p521-shrincs',
        title: ui.devMode ? 'Stronger ECC + Quantum (P-521 ∨ SHRINCS)' : 'Stronger ECC + Quantum',
        badge: 'No Current ECC',
        badgeCls: 'badge-cyan',
        desc: 'Path 1 uses Stronger ECC (P-521) for everyday spends; Path 2 is a Quantum Path fallback.'
      },
      {
        id: 'p2mr-triple',
        title: ui.devMode ? 'Triple-Bagged (secp256k1 ∧ P-521 ∧ SHRINCS)' : 'Triple-Bagged',
        badge: 'All 3 Required',
        badgeCls: 'badge-violet',
        desc: 'Single Hybrid path requiring Current ECC + Stronger ECC + Quantum-Proof signed together. Survives any 1 or 2 breaks.'
      },
      {
        id: 'p2mr-pure',
        title: ui.devMode ? 'Cold Quantum-Only (OP_CHECKSHRINCS only)' : 'Cold Quantum-Only',
        badge: 'Zero ECC',
        badgeCls: 'badge-emerald',
        desc: 'Single Quantum Path only. Zero elliptic-curve keys—ideal for long-term cold storage.'
      }
    ];

    const stdOptions = [
      {
        id: 'p2tr',
        title: ui.devMode ? `Taproot P2TR (${hrp}1p…)` : `Taproot (${hrp}1p…)`,
        badge: 'Modern Standard',
        badgeCls: 'badge-slate',
        desc: 'Current standard Bitcoin address with low fees. Supported by nearly all modern wallets.'
      },
      {
        id: 'p2wpkh',
        title: ui.devMode ? `Native SegWit P2WPKH (${hrp}1q…)` : `Native SegWit (${hrp}1q…)`,
        badge: 'Universal',
        badgeCls: 'badge-slate',
        desc: 'Supported by every Bitcoin wallet and exchange—even older services that don’t recognize newer formats yet.'
      }
    ];

    const tripwireChoices = [
      {
        id: 'all-ecc',
        title: 'Tripwire Armed',
        sub: ui.devMode ? 'Guards ECC path if proven broken' : 'Locks off ECC path if broken'
      },
      {
        id: 'none',
        title: 'No Tripwire',
        sub: 'Manual control'
      }
    ];

    const activePqOpt = pqOptions.find((o) => o.id === ui.receiveType) || pqOptions[0];
    const receiveDoors = buildReceivePreviewDoors(ui.receiveType, effectiveTripwire);
    const receivePreviewVault = C.buildCustomP2MRVault({
      network: s.network,
      seedPhrase: s.seedPhrase,
      keyIndex: ui.receivePreviewIndex,
      doors: receiveDoors
    });
    if (!receivePreviewVault.leaves.some((l) => l.id === ui.receiveActiveDoorId)) {
      ui.receiveActiveDoorId = receivePreviewVault.leaves[0].id;
    }
    const receivePreviewSit = {
      fastCracked: false,
      strongerCracked: false,
      quantumCracked: false,
      tripwireTriggered: false,
      stateLost: false
    };
    const receiveFlowHtml = renderStudioFlowLens(receivePreviewVault, receivePreviewSit, {
      activeDoorId: ui.receiveActiveDoorId,
      walkAttr: 'data-receive-walk-door',
      coinBtc: ui.receiveDepositBtc || 0.25,
      feeRate: 8,
      showCallout: false,
      coinLabel: 'NEW COIN'
    });

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Receive Bitcoin</h1>
          <p class="page-subtitle">Pick an address type, customize your vault and label, then share or test your live address below</p>
        </div>
      </div>

      <div class="receive-stack">
        <!-- 1. Address Type -->
        <section class="studio-section">
          <div class="studio-section-header">
            <h2 class="studio-section-title">
              <span class="studio-step-num">1</span>
              <span>Address Type</span>
            </h2>
          </div>

          <div class="receive-mode-tabs" role="tablist" aria-label="Address format family">
            <button type="button" class="receive-mode-tab ${isP2MR ? 'active' : ''}" data-receive-family="pq" role="tab" aria-selected="${isP2MR ? 'true' : 'false'}">
              <span class="receive-mode-tab-title">
                <span>Quantum-Ready</span>
                <span class="badge badge-emerald">${hrp}1z…</span>
              </span>
              <span class="receive-mode-tab-sub">Recommended · HashCover P2MR with Quantum-Proof backup</span>
            </button>
            <button type="button" class="receive-mode-tab ${!isP2MR ? 'active standard-active' : ''}" data-receive-family="std" role="tab" aria-selected="${!isP2MR ? 'true' : 'false'}">
              <span class="receive-mode-tab-title">
                <span>Standard Bitcoin</span>
                <span class="badge badge-slate">${hrp}1p / ${hrp}1q</span>
              </span>
              <span class="receive-mode-tab-sub">Use if the sender or exchange doesn’t support ${hrp}1z yet</span>
            </button>
          </div>
        </section>

        <!-- 2. Customize Vault / Format & Label -->
        <section class="studio-section">
          <div class="studio-section-header">
            <h2 class="studio-section-title">
              <span class="studio-step-num">2</span>
              <span>${isP2MR ? 'Customize Quantum-Ready Vault' : 'Standard Format & Label'}</span>
            </h2>
            <span class="text-muted" style="font-size:12px;">Updates your live address below automatically</span>
          </div>

          <div class="card" style="display:flex;flex-direction:column;gap:14px;">
            ${isP2MR ? `
              <div class="form-group" style="margin-bottom:0;">
                <div class="form-label">
                  <span>Vault Recipe</span>
                  <span class="text-muted" style="font-weight:400;">Which Spend Paths are built into this address</span>
                </div>
                <div class="recipe-dropdown ${ui.receiveRecipeOpen ? 'open' : ''}" id="receive-recipe-dropdown">
                  <button type="button" class="recipe-trigger" id="btn-receive-recipe-trigger" aria-expanded="${ui.receiveRecipeOpen ? 'true' : 'false'}" aria-haspopup="listbox">
                    <div style="min-width:0;">
                      <div class="recipe-trigger-title">
                        <span>${esc(activePqOpt.title)}</span>
                        <span class="badge ${activePqOpt.badgeCls}">${esc(activePqOpt.badge)}</span>
                      </div>
                      <div class="recipe-trigger-desc">${esc(activePqOpt.desc)}</div>
                    </div>
                    <span class="recipe-chevron" aria-hidden="true">
                      <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                    </span>
                  </button>

                  ${ui.receiveRecipeOpen ? `
                    <div class="recipe-menu" role="listbox">
                      ${pqOptions.map((opt) => {
                        const sel = ui.receiveType === opt.id;
                        return `
                          <button type="button" class="recipe-option ${sel ? 'selected' : ''}" data-receive-type="${opt.id}" role="option" aria-selected="${sel ? 'true' : 'false'}">
                            <div>
                              <div class="recipe-option-title">${esc(opt.title)}</div>
                              <div class="recipe-option-desc">${esc(opt.desc)}</div>
                            </div>
                            <span class="badge ${sel ? 'badge-emerald' : opt.badgeCls}">${sel ? 'Selected' : esc(opt.badge)}</span>
                          </button>
                        `;
                      }).join('')}
                    </div>
                  ` : ''}
                </div>
              </div>

              ${showTripwire ? `
                <div class="form-group" style="margin-bottom:0;">
                  <div class="form-label">
                    <span>Opt-In Tripwire</span>
                    <span class="text-muted" style="font-weight:400;">Optionally lock off ECC paths if a break is ever proven</span>
                  </div>
                  <div class="tripwire-pills">
                    ${tripwireChoices.map((tc) => {
                      const sel = ui.receiveTripwire === tc.id;
                      return `
                        <button type="button" class="path-pill ${sel ? 'selected path-cyan' : ''}" data-receive-tripwire="${tc.id}">
                          <span class="path-pill-name">${sel ? '✓ ' : ''}${esc(tc.title)}</span>
                          <span class="path-pill-sub">${esc(tc.sub)}</span>
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>
              ` : ''}
            ` : `
              <div class="grid-2" style="gap:10px;">
                ${stdOptions.map((opt) => {
                  const sel = ui.receiveType === opt.id;
                  return `
                    <button type="button" class="vault-radio-card ${sel ? 'selected' : ''}" data-receive-type="${opt.id}">
                      <div>
                        <div style="font-size:13.5px;font-weight:700;">${sel ? '✓ ' : ''}${esc(opt.title)}</div>
                        <div class="text-muted" style="font-size:12px;margin-top:3px;line-height:1.4;">${esc(opt.desc)}</div>
                      </div>
                      <span class="badge ${opt.badgeCls}">${esc(opt.badge)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            `}

            <div class="form-group" style="margin-bottom:0;">
              <div class="form-label" style="margin-bottom:6px;">
                <span>What You’re Getting · Spend Paths Preview <span class="text-muted" style="font-weight:400;">(at 8 sat/vB)</span></span>
                ${isP2MR ? `<button type="button" class="btn btn-ghost btn-sm" style="padding:2px 8px;min-height:22px;font-size:11px;" id="btn-receive-open-studio">Stress-test in Vault Studio →</button>` : ''}
              </div>
              ${receiveFlowHtml}
            </div>

            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="receive-label">Address Label (Optional)</label>
              <input type="text" id="receive-label" class="input" value="${esc(ui.receiveLabel)}" placeholder="e.g., Rainy Day Savings or Salary" />
            </div>
          </div>
        </section>

        <!-- 3. Your Receiving Address (QR + Copy + Test Deposit) -->
        <section class="studio-section">
          <div class="studio-section-header">
            <h2 class="studio-section-title">
              <span class="studio-step-num">3</span>
              <span>Your Receiving Address</span>
            </h2>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-generate-addr">
              ↻ Generate Fresh Address
            </button>
          </div>

          <div class="card receive-hero-card">
            <div class="receive-result-grid">
              <div class="receive-qr-frame">
                ${C.generateQrSvg(previewOut.address, M.OUTPUT_TYPE_META[previewOut.outputType].accent)}
              </div>

              <div class="receive-result-body">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <strong style="font-size:15.5px;">${esc(displayTitle)}</strong>
                  <span class="badge ${getOutputBadgeClass(previewOut.outputType)}">${esc(typeBadge(previewOut.outputType))}</span>
                  ${effectiveTripwire !== 'none' ? `<span class="badge badge-cyan">${esc(tripwireShort(effectiveTripwire))}</span>` : ''}
                  ${ui.devMode ? `<span class="badge badge-slate">Witness v${previewOut.witnessVersion}</span>` : ''}
                </div>

                ${renderCopyAddressBox(previewOut.address, '2px 0')}

                <div class="receive-paths-strip receive-paths-left" aria-label="Spend paths included in this address">
                  ${vaultInfo.paths.map((p) => `<span class="receive-path-chip ${p.tone}">${esc(p.label)}</span>`).join('')}
                </div>

                <div class="text-muted" style="font-size:12px;">
                  ${esc(vaultInfo.costNote)}
                </div>

                <!-- Simulated Deposit Bar -->
                <div class="receive-deposit-bar">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span style="font-size:12px;font-weight:600;color:#fdba74;">Test Deposit:</span>
                    ${[0.05, 0.25, 1].map((amt) => `
                      <button type="button" class="coin-preset-btn ${ui.receiveDepositBtc === amt ? 'active' : ''}" data-receive-deposit-amt="${amt}">${amt} BTC</button>
                    `).join('')}
                  </div>
                  <button type="button" class="btn btn-btc btn-sm" id="btn-faucet-fund">
                    + Simulate +${ui.receiveDepositBtc} BTC
                  </button>
                </div>
              </div>
            </div>

            <div class="text-muted" style="font-size:11.5px;">
              Deposits here are simulated locally in your browser. For real signet coins, try <a href="https://faucet.shrincsnet.com" target="_blank" rel="noopener" class="text-emerald">faucet.shrincsnet.com</a> &amp; <a href="https://mempool.shrincsnet.com" target="_blank" rel="noopener" class="text-emerald">mempool.shrincsnet.com</a>.
            </div>

            <details class="tech-drawer" ${ui.devMode ? 'open' : ''}>
              <summary>Under the hood: Spend Path Tree &amp; Output Descriptor</summary>
              <div class="tech-drawer-body">
                ${renderMerkleTreeHtml(previewOut, s.threatLevel, effectiveTripwire)}
                <div style="margin-top:8px;">
                  <div class="form-label" style="margin-bottom:4px;">Output Descriptor</div>
                  <div class="witness-item">${esc(previewOut.descriptor)}</div>
                </div>
              </div>
            </details>
          </div>
        </section>

        ${s.generatedAddresses.length > 0 ? `
          <section class="card">
            <div class="card-header" style="margin-bottom:10px;">
              <div>
                <h2 class="card-title" style="font-size:14.5px;">Recent Addresses (${s.generatedAddresses.length})</h2>
                <div class="card-subtitle">Click any saved address to load it above</div>
              </div>
            </div>
            <div class="recent-addr-list">
              ${s.generatedAddresses.slice(0, 6).map((a) => {
                const isCurr = matchingRecord && matchingRecord.id === a.id;
                return `
                  <button type="button" class="recent-addr-row ${isCurr ? 'active' : ''}" data-select-saved-addr="${esc(a.id)}">
                    <div style="min-width:0;">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <strong style="font-size:12.5px;">${esc(a.label)}</strong>
                        <span class="badge ${getOutputBadgeClass(a.outputType)}">${esc(typeBadge(a.outputType))}</span>
                      </div>
                      <div class="mono text-muted" style="font-size:11px;margin-top:2px;">${esc(M.shortHex(a.outputInfo.address, 14, 10))}</div>
                    </div>
                    <span class="text-muted" style="font-size:11px;white-space:nowrap;">${isCurr ? 'Showing' : 'Show'}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </section>
        ` : ''}
      </div>
    `;
  }

  // --- VIEW 5: MY COINS (UTXOs) ---
  function renderUtxosView() {
    const s = wallet.state;
    const filtered = s.utxos.filter((u) => {
      const ev = wallet.evaluateUtxoStatus(u);
      if (ui.utxoFilter === 'legacy') return !ev.isP2MR;
      if (ui.utxoFilter === 'p2mr') return ev.isP2MR;
      if (ui.utxoFilter === 'exposed') return ev.status === 'exposed';
      return true;
    });

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">My Coins</h1>
          <p class="page-subtitle">Compare your Standard Bitcoin coins and Quantum-Ready vaults</p>
        </div>
        <button class="btn btn-primary btn-sm" data-nav="upgrade">${ICON_SHIELD} Upgrade Standard Coins</button>
      </div>

      <div class="filter-pills">
        ${[
          { id: 'all', label: `All (${s.utxos.length})` },
          { id: 'legacy', label: `Standard Bitcoin (${s.utxos.filter((u) => !M.OUTPUT_TYPE_META[u.outputType].isP2MR).length})` },
          { id: 'p2mr', label: `Quantum-Ready (${s.utxos.filter((u) => M.OUTPUT_TYPE_META[u.outputType].isP2MR).length})` },
          { id: 'exposed', label: `Simulated Risk (${s.utxos.filter((u) => wallet.evaluateUtxoStatus(u).status === 'exposed').length})` }
        ].map((f) => `<button class="pill-btn ${ui.utxoFilter === f.id ? 'active' : ''}" data-utxo-filter="${f.id}">${f.label}</button>`).join('')}
      </div>

      <div class="utxo-list">
        ${filtered.length === 0 ? `<div class="card text-muted">No coins match this filter.</div>` : filtered.map((u) => {
          const ev = wallet.evaluateUtxoStatus(u);
          return `
            <div class="utxo-card ${ev.status === 'exposed' ? 'exposed' : (ev.status === 'tripwire-saved' ? 'tripwire-saved' : '')}">
              <div class="utxo-top">
                <div>
                  <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                    <strong style="font-size:14.5px;">${esc(u.label)}</strong>
                    <span class="badge ${ev.badgeClass}">${ui.devMode ? ev.devBadgeLabel : ev.badgeLabel}</span>
                    ${u.tripwire && u.tripwire !== 'none' ? `<span class="badge badge-cyan">${tripwireShort(u.tripwire)}</span>` : ''}
                    ${ui.devMode ? `<span class="badge ${getOutputBadgeClass(u.outputType)}">${typeBadge(u.outputType)}</span>` : ''}
                  </div>
                  <div class="text-muted" style="font-size:12.5px;margin-top:5px;">${esc(ui.devMode ? ev.devReason : ev.userReason)}</div>
                  ${ui.devMode ? `<div class="mono text-muted" style="font-size:11px;margin-top:4px;word-break:break-all;">${esc(u.outputInfo.address)}</div>` : ''}
                </div>
                <div style="text-align:right;">
                  <div class="mono" style="font-size:16px;font-weight:700;">${M.formatBtc(u.amountSats)} BTC</div>
                  <div class="text-muted" style="font-size:12px;">${M.formatUsd(u.amountSats)}</div>
                </div>
              </div>
              <div class="action-row">
                <button class="btn btn-secondary btn-sm" data-inspect-utxo="${esc(u.id)}">${ICON_LOCK} Inspect Locks</button>
                <button class="btn btn-ghost btn-sm" data-spend-utxo="${esc(u.id)}">${ICON_SEND} Spend</button>
                ${!ev.isP2MR ? `<button class="btn btn-secondary btn-sm" data-quick-upgrade-utxo="${esc(u.id)}">${ICON_SHIELD} Upgrade Coin</button>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // --- VIEW 6: SAFETY LAB (EMERGENCY DRILLS & BACKUP RECOVERY) ---
  function renderLabView() {
    const s = wallet.state;
    const bal = wallet.getBalances();

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Safety Lab</h1>
          <p class="page-subtitle">Practice two rare scenarios safely: a future quantum emergency and losing your phone</p>
        </div>
        <div class="action-row">
          <button class="btn btn-secondary btn-sm" id="btn-export-backup">Download Vault Backup</button>
          <button class="btn btn-ghost btn-sm" id="btn-lab-reset">Reset Demo</button>
        </div>
      </div>

      <!-- 1. Hypothetical Tripwire Drill -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">1. Explore Hypothetical Scenarios &amp; Tripwire Limits</h2>
            <div class="card-subtitle">There is no current evidence of a quantum or classical break in Bitcoin’s elliptic-curve cryptography—test a hypothetical <strong>Secret Early Attack</strong> vs. <strong>Tripwire Triggered</strong> to see what a tripwire actually buys you</div>
          </div>
          <span class="badge ${s.threatLevel === 'healthy' ? 'badge-emerald' : (s.threatLevel === 'secret-attack' ? 'badge-amber' : (s.threatLevel === 'secp256k1-broken' ? 'badge-cyan' : 'badge-rose'))}">
            ${esc(ui.devMode ? M.THREAT_META[s.threatLevel].devLabel : M.THREAT_META[s.threatLevel].userLabel)}
          </span>
        </div>

        <div class="option-grid" style="margin-bottom:16px;">
          ${['healthy', 'secret-attack', 'secp256k1-broken', 'all-ecc-broken'].map((lvl) => {
            const tm = M.THREAT_META[lvl];
            const active = s.threatLevel === lvl;
            const bCls = lvl === 'healthy' ? 'badge-emerald'
              : (lvl === 'secret-attack' ? 'badge-amber'
                : (lvl === 'secp256k1-broken' ? 'badge-cyan' : 'badge-rose'));
            return `
              <button class="option-card ${active ? 'selected' : ''}" data-threat="${lvl}">
                <div class="option-card-top">
                  <span class="option-card-title">${esc(ui.devMode ? tm.devLabel : tm.userLabel)}</span>
                  <span class="badge ${bCls}">${active ? 'Active' : 'Try This'}</span>
                </div>
                <div class="option-card-desc">${esc(ui.devMode ? tm.devDesc : tm.userDesc)}</div>
              </button>
            `;
          }).join('')}
        </div>

        <div class="table-wrap">
          <table class="spec-table">
            <thead>
              <tr>
                <th>Coin</th>
                <th>Tripwire Setting</th>
                <th>${ui.devMode ? 'secp256k1' : 'Current ECC'}</th>
                <th>${ui.devMode ? 'P-521' : 'Stronger ECC'}</th>
                <th>${ui.devMode ? 'SHRINCS' : 'Quantum-Proof'}</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              ${s.utxos.map((u) => {
                const ev = wallet.evaluateUtxoStatus(u);
                const secpCell = !ev.hasSecp ? '<span class="text-muted">—</span>'
                  : (ev.secpTripped ? '<span class="badge badge-cyan">Locked Off</span>'
                    : (ev.secpExposed ? '<span class="badge badge-rose">Exposed</span>' : '<span class="badge badge-slate">Open</span>'));
                const p521Cell = !ev.hasP521 ? '<span class="text-muted">—</span>'
                  : (ev.p521Tripped ? '<span class="badge badge-cyan">Locked Off</span>'
                    : (ev.p521Exposed ? '<span class="badge badge-rose">Exposed</span>' : '<span class="badge badge-slate">Open</span>'));
                const shrincsCell = !ev.hasShrincs ? '<span class="text-muted">None</span>'
                  : '<span class="badge badge-emerald">Safe</span>';

                return `
                  <tr>
                    <td>
                      <strong>${esc(u.label)}</strong>
                      <div class="mono text-muted" style="font-size:11px;">${M.formatBtcTrim(u.amountSats)} BTC</div>
                    </td>
                    <td>
                      <div style="font-size:12px;">${u.outputType === 'p2mr-pure' ? '<span class="text-emerald">Not Needed (PQ Only)</span>' : esc(tripwireShort(u.tripwire))}</div>
                    </td>
                    <td>${secpCell}</td>
                    <td>${p521Cell}</td>
                    <td>${shrincsCell}</td>
                    <td><span class="badge ${ev.badgeClass}">${ui.devMode ? ev.devBadgeLabel : ev.badgeLabel}</span></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        ${bal.exposedCount > 0 ? `
          <div class="callout ${s.threatLevel === 'secret-attack' ? 'amber' : 'rose'}" style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <div>
              <strong>${bal.exposedCount} coin${bal.exposedCount > 1 ? 's' : ''} (${M.formatBtcTrim(bal.exposedSats)} BTC) at risk!</strong>
              <span class="text-muted">
                ${s.threatLevel === 'secret-attack'
                  ? ' Because the tripwire hasn’t fired yet, only your <strong>Cold Quantum-Only Vault</strong> and <strong>Extra-Strong Spending Vault</strong> (no standard lock) stayed completely insulated!'
                  : ' Notice how coins opted into the Tripwire locked off the compromised elliptic-curve path once triggered, while No Tripwire and Standard Bitcoin coins stayed exposed.'}
              </span>
            </div>
            <button class="btn btn-sm btn-secondary" data-nav="upgrade">Explore Upgrade</button>
          </div>
        ` : ''}
      </section>

      <!-- 2. Lost Phone / Seed Backup Drill -->
      <section class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">2. Test Losing Your Phone (12-Word Seed Recovery)</h2>
            <div class="card-subtitle">
              ${ui.devMode
                ? 'SHRINCS uses compact stateful one-time slots (324–548 B) on-device, with a 5,777 B stateless SPHINCS+ safety net if local state is lost.'
                : 'To keep Quantum-Proof fees low, this device tracks tiny one-time keys. If you ever lose your phone and restore from your 12-word phrase, your wallet safely falls back to a larger emergency backup proof so your bitcoin is never stuck.'}
            </div>
          </div>
          <button class="btn btn-danger-outline btn-sm" id="btn-wipe-all-state">${ICON_WARN} Simulate Lost Phone</button>
        </div>

        <div class="grid-2">
          ${s.shrincsKeys.map((k) => {
            const heldUtxos = s.utxos.filter((u) => u.shrincsKeyId === k.id);
            const heldSats = heldUtxos.reduce((sum, u) => sum + u.amountSats, 0);
            const remaining = Math.max(0, k.maxCompactSlots - k.stateIndex);
            return `
              <div class="utxo-card ${k.stateLost ? 'exposed' : ''}">
                <div class="utxo-top">
                  <div>
                    <strong>${esc(k.label)}</strong>
                    <div class="text-muted" style="font-size:11.5px;margin-top:2px;">
                      ${k.stateLost
                        ? 'Phone memory wiped — using Emergency Seed Backup mode'
                        : `${remaining} low-fee Quantum-Proof uses left on this device`}
                    </div>
                  </div>
                  <span class="badge ${k.stateLost ? 'badge-rose' : 'badge-emerald'}">
                    ${k.stateLost ? 'Recovery Mode' : 'Low-Fee Ready'}
                  </span>
                </div>

                ${ui.devMode ? `
                  <div class="slot-grid">
                    ${M.STATEFUL_SIG_CURVE.map((sigB, idx) => {
                      const cls = k.stateLost ? 'lost' : (idx < k.stateIndex ? 'used' : (idx === k.stateIndex ? 'next' : ''));
                      return `
                        <div class="slot-cell ${cls}" title="Stateful slot #${idx}: ${sigB} bytes">
                          <span>#${idx}</span>
                          <span>${sigB}B</span>
                        </div>
                      `;
                    }).join('')}
                  </div>
                ` : `
                  <div class="meter-track" style="height:8px;">
                    <div class="meter-seg-safe" style="width:${k.stateLost ? 0 : (remaining / k.maxCompactSlots) * 100}%;"></div>
                  </div>
                `}

                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px;">
                  <span class="mono text-muted" style="font-size:11.5px;">Holds: ${M.formatBtcTrim(heldSats)} BTC</span>
                  <div style="display:flex;gap:6px;">
                    ${!k.stateLost
                      ? `<button class="btn btn-ghost btn-sm" data-wipe-key="${esc(k.id)}">Simulate Wipe</button>`
                      : (heldUtxos.length > 0
                          ? `<button class="btn btn-primary btn-sm" data-sweep-stateless="${esc(k.id)}">Recover &amp; Refresh Low-Fee Vault</button>`
                          : `<span class="badge badge-slate">Empty Vault</span>`)}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  // --- VIEW: VAULT STUDIO (3-ZONE VISUAL PLAYGROUND) ---
  const STUDIO_PRESETS = {
    'hybrid-and': {
      label: 'Hybrid ECC + Quantum',
      desc: 'Path 1 requires BOTH Current ECC (secp256k1) & Stronger ECC (P-521) together (with Tripwire armed); Path 2 is a Quantum Path fallback.',
      doors: [
        { id: 'd1', name: 'Hybrid ECC Path', locks: ['secp256k1', 'p521'], tripwire: true },
        { id: 'd2', name: 'Quantum Path', locks: ['shrincs'], tripwire: false }
      ]
    },
    'stronger-quantum': {
      label: 'Stronger ECC + Quantum',
      desc: 'Path 1 uses Stronger ECC (P-521, with Tripwire armed) for everyday spending; Path 2 is a Quantum Path fallback (no secp256k1).',
      doors: [
        { id: 'd1', name: 'Stronger ECC Path', locks: ['p521'], tripwire: true },
        { id: 'd2', name: 'Quantum Path', locks: ['shrincs'], tripwire: false }
      ]
    },
    'triple-bagged': {
      label: 'Triple-Bagged (All Three Hybrid)',
      desc: 'Single Spend Path requiring Current ECC + Stronger ECC + Quantum-Proof signed together. Survives any 1 or 2 schemes breaking (ECC or Quantum).',
      doors: [
        { id: 'd1', name: 'Triple-Bagged Hybrid Path', locks: ['secp256k1', 'p521', 'shrincs'], tripwire: false }
      ]
    },
    'cold-quantum': {
      label: 'Cold Quantum-Only',
      desc: 'Single Quantum Path only (SHRINCS). Zero elliptic-curve keys—immune even to a secret early ECC break.',
      doors: [
        { id: 'd1', name: 'Quantum Path', locks: ['shrincs'], tripwire: false }
      ]
    }
  };

  function isStudioNormal(sit) {
    return !sit.fastCracked && !sit.strongerCracked && !sit.quantumCracked && !sit.tripwireTriggered && !sit.stateLost;
  }

  function evaluateStudioDoor(leaf, sit) {
    const isAttack = sit.fastCracked || sit.strongerCracked || sit.quantumCracked;

    const lockStates = leaf.locks.map((lk) => {
      const isEcc = lk === 'secp256k1' || lk === 'p521';
      const hasTripwire = Boolean(leaf.tripwire && isEcc);
      const isCracked =
        (lk === 'secp256k1' && sit.fastCracked) ||
        (lk === 'p521' && sit.strongerCracked) ||
        (lk === 'shrincs' && sit.quantumCracked);

      if (sit.tripwireTriggered && hasTripwire) {
        return {
          kind: lk,
          hasTripwire: true,
          status: 'tripped',
          shortBadge: isAttack && isCracked ? 'TRIPWIRE · BLOCKED' : 'TRIPWIRE · OFF',
          text: isAttack && isCracked ? 'Locked off by Tripwire (attack stopped!)' : 'Locked off by Tripwire'
        };
      }
      if (isAttack) {
        if (isCracked) {
          return {
            kind: lk,
            hasTripwire,
            status: 'cracked',
            shortBadge: hasTripwire ? 'CRACKED (UNTRIPPED)' : 'CRACKED!',
            text: hasTripwire ? 'Cracked — Tripwire not triggered yet!' : 'Cracked by attacker!'
          };
        }
        return {
          kind: lk,
          hasTripwire,
          status: 'holding',
          shortBadge: lk === 'shrincs' ? 'QUANTUM · HOLDS' : 'HOLDS',
          text: lk === 'shrincs' ? 'Quantum-Proof — holds!' : 'Not cracked — holds!'
        };
      }
      return {
        kind: lk,
        hasTripwire,
        status: 'open',
        shortBadge: 'YOUR KEY · READY',
        text: 'Your key opens'
      };
    });

    const anyTripped = lockStates.some((l) => l.status === 'tripped');
    const allCracked = lockStates.every((l) => l.status === 'cracked');

    const ownerCanSpend = !anyTripped;
    const attackerCanSteal = isAttack && !anyTripped && allCracked;

    if (anyTripped) {
      return {
        doorStatus: 'tripped',
        ownerCanSpend,
        attackerCanSteal,
        lockStates,
        summary: 'Path locked off by Tripwire — ECC spending disabled for everyone.'
      };
    }
    if (isAttack) {
      return {
        doorStatus: allCracked ? 'breached' : 'held',
        ownerCanSpend,
        attackerCanSteal,
        lockStates,
        summary: allCracked
          ? 'BREACHED! Every lock required on this path was cracked—an attacker can steal here.'
          : (lockStates.some((l) => l.status === 'cracked')
              ? 'SAFE FOR YOU · ATTACKER BLOCKED! One lock cracked, but the hybrid companion lock held.'
              : 'SAFE FOR YOU · ATTACKER BLOCKED! You can still spend here; attacker cannot forge.')
      };
    }
    return {
      doorStatus: 'open',
      ownerCanSpend,
      attackerCanSteal,
      lockStates,
      summary: 'Single transaction spend path ready for you'
    };
  }

  function lockDisplayName(lk, stateLost = false) {
    if (lk === 'secp256k1') return ui.devMode ? 'secp256k1 (64 B)' : 'Current ECC';
    if (lk === 'p521') return ui.devMode ? 'P-521 (132 B)' : 'Stronger ECC';
    if (stateLost) return ui.devMode ? 'SHRINCS Stateless (5,777 B)' : 'Quantum-Proof (Stateless)';
    return ui.devMode ? 'SHRINCS Stateful (324 B)' : 'Quantum-Proof Lock';
  }

  function formatPctOfCoin(feeSats, coinSats) {
    if (!coinSats || coinSats <= 0) return '—';
    const pct = (feeSats / coinSats) * 100;
    if (pct >= 100) return '>100% · UNSPENDABLE';
    if (pct >= 10) return `${pct.toFixed(1)}% of coin`;
    if (pct >= 0.1) return `${pct.toFixed(2)}%`;
    return '<0.1%';
  }

  function formatStudioPathFee(leaf, sit, opts = {}) {
    const coinBtc = opts.coinBtc !== undefined ? opts.coinBtc : ui.studioCoinBtc;
    const feeRate = opts.feeRate !== undefined ? opts.feeRate : ui.studioFeeRate;
    const coinSats = Math.max(1000, Math.round((parseFloat(coinBtc) || 0.1) * 1e8));
    if (!leaf.hasShrincs) {
      const feeSats = leaf.vbytes * feeRate;
      const pct = (feeSats / coinSats) * 100;
      return {
        primary: `${M.formatUsd(feeSats)} (${formatPctOfCoin(feeSats, coinSats)})`,
        detail: ui.devMode ? `${leaf.vbytes} vB · ${leaf.sigBytes} B sig` : '',
        vbytes: leaf.vbytes,
        sigBytes: leaf.sigBytes,
        feePct: pct,
        unspendable: feeSats >= coinSats - 546
      };
    }
    const statefulFee = leaf.vbytes * feeRate;
    const statelessFee = leaf.statelessVbytes * feeRate;
    if (sit.stateLost) {
      const pct = (statelessFee / coinSats) * 100;
      return {
        primary: `Stateless: ${M.formatUsd(statelessFee)} (${formatPctOfCoin(statelessFee, coinSats)})`,
        detail: ui.devMode
          ? `${leaf.statelessVbytes.toLocaleString()} vB · ${leaf.statelessSigBytes.toLocaleString()} B sig`
          : `Stateful: ${M.formatUsd(statefulFee)} (${formatPctOfCoin(statefulFee, coinSats)})`,
        vbytes: leaf.statelessVbytes,
        sigBytes: leaf.statelessSigBytes,
        feePct: pct,
        unspendable: statelessFee >= coinSats - 546
      };
    }
    const pct = (statefulFee / coinSats) * 100;
    return {
      primary: `Stateful: ${M.formatUsd(statefulFee)} (${formatPctOfCoin(statefulFee, coinSats)})`,
      detail: ui.devMode
        ? `${leaf.vbytes} vB · Stateless: ${M.formatUsd(statelessFee)} (${formatPctOfCoin(statelessFee, coinSats)})`
        : `Stateless: ${M.formatUsd(statelessFee)} (${formatPctOfCoin(statelessFee, coinSats)})`,
      vbytes: leaf.vbytes,
      sigBytes: leaf.sigBytes,
      feePct: pct,
      unspendable: statefulFee >= coinSats - 546
    };
  }

  function renderStudioDoorsLens(vault, sit) {
    const isAttack = sit.fastCracked || sit.strongerCracked || sit.quantumCracked;
    const evals = vault.leaves.map((leaf) => ({ leaf, ev: evaluateStudioDoor(leaf, sit) }));
    const anyBreached = evals.some((x) => x.ev.doorStatus === 'breached');
    const activeId = ui.studioActiveDoorId;

    const chamberMsg = isAttack
      ? (anyBreached
          ? `<strong class="text-rose">VAULT BREACHED!</strong> An attacker only needs <strong>ONE</strong> open weak door to drain the vault—try turning on <strong>Tripwire Triggered</strong> or stacking a second lock in Custom Builder!`
          : `<strong class="text-emerald">VAULT HELD!</strong> Even under the selected break(s), every path either held with a second lock or was sealed by a Tripwire.`)
      : (sit.tripwireTriggered
          ? `<strong>Tripwire Triggered:</strong> Tripwired ECC doors are sealed shut (cyan), while your remaining open doors stay spendable.`
          : `Your bitcoin sits inside one sealed vault. Tap <strong>ANY ONE</strong> open door to walk through it—all other doors stay hidden from Bitcoin.`);

    return `
      <div class="vault-chamber-core ${anyBreached ? 'breached' : ''}">
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="badge ${anyBreached ? 'badge-rose' : 'badge-emerald'}">${anyBreached ? 'Vault Breached' : 'Vault Chamber'}</span>
            <strong>${vault.leaves.length} ${vault.leaves.length === 1 ? 'Door' : 'Alternative Doors (OR)'}</strong>
          </div>
          <div class="text-muted" style="font-size:12.5px;margin-top:5px;">${chamberMsg}</div>
        </div>
      </div>

      <div class="doors-grid">
        ${evals.map(({ leaf, ev }, idx) => {
          const isSelected = !isAttack && ev.doorStatus === 'open' && activeId === leaf.id;
          const isShadowed = !isAttack && activeId && activeId !== leaf.id && ev.doorStatus === 'open';
          const doorClass = ev.doorStatus === 'breached' ? 'breached'
            : (ev.doorStatus === 'tripped' || ev.doorStatus === 'held' ? 'held'
              : (isSelected ? 'opened' : (isShadowed ? 'shadowed' : '')));
          const feeInfo = formatStudioPathFee(leaf, sit);

          let statusPill = '';
          if (ev.doorStatus === 'breached') statusPill = '<span class="badge badge-rose">BREACHED</span>';
          else if (ev.doorStatus === 'tripped') statusPill = '<span class="badge badge-cyan">TRIPPED OFF</span>';
          else if (ev.doorStatus === 'held') statusPill = '<span class="badge badge-emerald">BLOCKED</span>';
          else if (isSelected) statusPill = '<span class="badge badge-emerald">OPENED</span>';
          else if (isShadowed) statusPill = '<span class="badge badge-slate">HIDDEN</span>';

          return `
            <div class="vault-door ${doorClass}">
              <div class="door-header">
                <div>
                  <strong style="font-size:14px;">Spend Path ${idx + 1}: ${esc(leaf.name)}</strong>
                  <div class="text-muted" style="font-size:11.5px;margin-top:2px;">
                    Fee: <strong class="mono ${leaf.hasShrincs && sit.stateLost ? 'text-violet' : 'text-emerald'}">${esc(feeInfo.primary)}</strong>
                    ${feeInfo.detail ? ` <span class="mono">(${esc(feeInfo.detail)})</span>` : ''}
                    ${leaf.tripwire ? ' · <span class="text-cyan">Tripwire</span>' : ''}
                  </div>
                </div>
                ${statusPill}
              </div>

              <div class="deadbolt-stack">
                ${ev.lockStates.map((ls, lIdx) => `
                  <div class="deadbolt-item ${ls.status}">
                    <span><strong>${esc(lockDisplayName(ls.kind, sit.stateLost))}</strong></span>
                    <span class="mono" style="font-size:10.5px;">${esc(ls.text)}</span>
                  </div>
                  ${lIdx < ev.lockStates.length - 1 ? '<div class="and-joiner">+ AND +</div>' : ''}
                `).join('')}
              </div>

              <div class="text-muted" style="font-size:11.5px;">${esc(ev.summary)}</div>

              ${!isAttack && ev.doorStatus === 'open' ? `
                <button class="btn ${isSelected ? 'btn-primary' : 'btn-secondary'} btn-sm full-width" data-studio-walk-door="${esc(leaf.id)}">
                  ${isSelected ? '✓ Spending Through This Door (Others Hidden)' : 'Walk Through This Door →'}
                </button>
              ` : ''}

              ${ui.devMode ? `<div class="script-code">${esc(leaf.scriptAsm)}</div>` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderStudioFlowLens(vault, sit, opts = {}) {
    const isAttack = sit.fastCracked || sit.strongerCracked || sit.quantumCracked;
    const evals = vault.leaves.map((leaf) => ({ leaf, ev: evaluateStudioDoor(leaf, sit) }));
    const walkAttr = opts.walkAttr || 'data-studio-walk-door';
    const showCallout = opts.showCallout !== undefined ? opts.showCallout : true;
    const coinLabel = opts.coinLabel || 'YOUR COIN';
    const coinBtc = opts.coinBtc !== undefined ? opts.coinBtc : ui.studioCoinBtc;
    let activeDoorId = opts.activeDoorId !== undefined ? opts.activeDoorId : ui.studioActiveDoorId;

    // Auto-select an open spendable path if the currently highlighted path is closed
    const curEval = evals.find((x) => x.leaf.id === activeDoorId);
    if (!curEval || !curEval.ev.ownerCanSpend) {
      const firstSpendable = evals.find((x) => x.ev.ownerCanSpend);
      if (firstSpendable) {
        activeDoorId = firstSpendable.leaf.id;
        if (opts.activeDoorId === undefined) ui.studioActiveDoorId = firstSpendable.leaf.id;
      }
    }

    const count = vault.leaves.length;
    const rowH = 142;
    const topPad = 40;
    const bottomPad = 24;
    const svgH = Math.max(count === 1 ? 196 : 290, topPad + count * rowH + bottomPad);
    const svgW = 900;
    const midY = topPad + (count * rowH) / 2;
    const startX = 112;
    const pipeLeft = 172;
    const pipeRight = 710;
    const endX = 768;

    const anyBreached = evals.some((x) => x.ev.attackerCanSteal);
    const spendableCount = evals.filter((x) => x.ev.ownerCanSpend).length;
    const anyOwnerSpend = spendableCount > 0;

    // Right-side outcome target Y positions
    const ownerTargetY = isAttack ? midY - 46 : midY;
    const attackTargetY = midY + 46;

    // Source lane Y offsets on YOUR COIN
    const ownerStartY = isAttack ? midY - 11 : midY;
    const attackStartY = midY + 11;

    let pathsSvg = '';
    evals.forEach(({ leaf, ev }, i) => {
      const y = topPad + i * rowH + rowH / 2;
      const isSelected = ev.ownerCanSpend && activeDoorId === leaf.id;
      const ownerLaneY = isAttack ? y - 11 : y;
      const attackLaneY = y + 11;

      const cells = [];
      ev.lockStates.forEach((ls) => {
        const isEcc = ls.kind === 'secp256k1' || ls.kind === 'p521';
        let subTag = sit.stateLost ? 'Stateless Backup · 5,777 B' : 'Stateful · 324 B (slot #0)';
        let subColor = sit.stateLost ? '#c4b5fd' : '#6ee7b7';
        if (isEcc) {
          if (ls.hasTripwire) {
            subTag = sit.tripwireTriggered ? 'Tripwire: FIRED' : 'Tripwire: Armed';
            subColor = '#67e8f9';
          } else {
            subTag = 'No Tripwire';
            subColor = '#64748b';
          }
        }
        const cellTitle = ls.kind === 'shrincs'
          ? (ui.devMode ? 'SHRINCS' : 'Quantum-Proof Lock')
          : lockDisplayName(ls.kind, sit.stateLost);
        cells.push({
          title: cellTitle,
          status: ls.status,
          statusText: ls.shortBadge,
          subTag,
          subColor
        });
      });

      const isHybrid = cells.length > 1;
      const cellW = cells.length >= 4 ? 130 : (cells.length === 3 ? 174 : (cells.length === 2 ? 204 : 260));
      const blockW = cellW * cells.length;
      const blockH = 76;
      const blockX = (pipeLeft + pipeRight) / 2 - blockW / 2;
      const blockY = y - blockH / 2;
      const blockRight = blockX + blockW;

      // --- LANE 1 (TOP): YOUR SPEND PIPE (GREEN) ---
      const ownerIn = `M ${startX} ${ownerStartY} C ${startX + 40} ${ownerStartY}, ${pipeLeft - 36} ${ownerLaneY}, ${pipeLeft} ${ownerLaneY} L ${blockX} ${ownerLaneY}`;
      const ownerOut = `M ${blockRight} ${ownerLaneY} L ${pipeRight} ${ownerLaneY} C ${pipeRight + 36} ${ownerLaneY}, ${endX - 40} ${ownerTargetY}, ${endX} ${ownerTargetY}`;

      pathsSvg += `<path d="${ownerIn}" fill="none" stroke="#182230" stroke-width="7" stroke-linecap="round"/>`;
      pathsSvg += `<path d="${ownerOut}" fill="none" stroke="#182230" stroke-width="7" stroke-linecap="round"/>`;

      if (ev.ownerCanSpend) {
        const ownerOpacity = isSelected ? 1 : 0.45;
        const ownerStrokeW = isSelected ? 3.8 : 2.6;
        pathsSvg += `<path d="${ownerIn}" fill="none" stroke="#10b981" stroke-width="${ownerStrokeW}" stroke-linecap="round" class="${isSelected ? 'flow-active' : ''}" opacity="${ownerOpacity}"/>`;
        pathsSvg += `<path d="${ownerOut}" fill="none" stroke="#10b981" stroke-width="${ownerStrokeW}" stroke-linecap="round" class="${isSelected ? 'flow-active' : ''}" opacity="${ownerOpacity}"/>`;
      } else {
        const stopCol = ev.doorStatus === 'tripped' ? '#06b6d4' : '#f59e0b';
        pathsSvg += `<path d="${ownerIn}" fill="none" stroke="${stopCol}" stroke-width="2.6" stroke-linecap="round" opacity="0.5"/>`;
        // Crisp stop bar on left edge showing owner cannot use this path
        pathsSvg += `<line x1="${blockX - 5}" y1="${ownerLaneY - 6}" x2="${blockX - 5}" y2="${ownerLaneY + 6}" stroke="${stopCol}" stroke-width="2.4" stroke-linecap="round"/>`;
      }

      // --- LANE 2 (BOTTOM): ATTACKER PIPE (RED — shown whenever any crack checkbox is ON) ---
      if (isAttack) {
        const atkIn = `M ${startX} ${attackStartY} C ${startX + 40} ${attackStartY}, ${pipeLeft - 36} ${attackLaneY}, ${pipeLeft} ${attackLaneY} L ${blockX} ${attackLaneY}`;
        const atkOut = `M ${blockRight} ${attackLaneY} L ${pipeRight} ${attackLaneY} C ${pipeRight + 36} ${attackLaneY}, ${endX - 40} ${attackTargetY}, ${endX} ${attackTargetY}`;

        pathsSvg += `<path d="${atkIn}" fill="none" stroke="#182230" stroke-width="7" stroke-linecap="round"/>`;
        pathsSvg += `<path d="${atkOut}" fill="none" stroke="#182230" stroke-width="7" stroke-linecap="round"/>`;

        if (ev.attackerCanSteal) {
          pathsSvg += `<path d="${atkIn}" fill="none" stroke="#ef4444" stroke-width="3.8" stroke-linecap="round" class="flow-active"/>`;
          pathsSvg += `<path d="${atkOut}" fill="none" stroke="#ef4444" stroke-width="3.8" stroke-linecap="round" class="flow-active"/>`;
        } else {
          // Attacker probes up to the block and gets STOPPED DEAD with a shield bar!
          pathsSvg += `<path d="${atkIn}" fill="none" stroke="#ef4444" stroke-width="2.8" stroke-linecap="round" class="flow-active" opacity="0.65"/>`;
          pathsSvg += `<line x1="${blockX - 5}" y1="${attackLaneY - 7}" x2="${blockX - 5}" y2="${attackLaneY + 7}" stroke="#10b981" stroke-width="2.8" stroke-linecap="round"/>`;
        }
      }

      // --- UNIFIED SPEND PATH BLOCK STYLING ---
      let outerStroke = '#475569';
      let outerFill = '#0f172a';
      let pillText = isHybrid ? `HYBRID · ALL ${cells.length} REQUIRED` : 'SINGLE LOCK';
      let pillBg = '#1e293b';
      let pillFg = '#cbd5e1';

      if (ev.attackerCanSteal) {
        outerStroke = '#ef4444'; outerFill = '#240f14';
        pillText = isHybrid ? 'HYBRID BREACHED · ATTACKER STEALS' : 'BREACHED · ATTACKER STEALS';
        pillBg = '#45121a'; pillFg = '#fca5a5';
      } else if (ev.doorStatus === 'tripped') {
        outerStroke = '#06b6d4'; outerFill = '#0a1f28';
        pillText = isAttack ? 'SAVED BY TRIPWIRE · PATH OFF' : 'TRIPWIRE · PATH OFF';
        pillBg = '#0d3140'; pillFg = '#67e8f9';
      } else if (isAttack && ev.ownerCanSpend) {
        outerStroke = '#10b981'; outerFill = '#0b221a';
        pillText = isHybrid ? 'SAFE · YOU SPEND · ATTACK BLOCKED' : 'SAFE · YOU SPEND · ATTACK BLOCKED';
        pillBg = '#0f3628'; pillFg = '#6ee7b7';
      } else if (isSelected) {
        outerStroke = '#10b981'; outerFill = '#0c231b';
        pillText = isHybrid ? `ACTIVE HYBRID · ALL ${cells.length} SIGNED TOGETHER` : 'ACTIVE SPEND PATH';
        pillBg = '#0f3628'; pillFg = '#6ee7b7';
      }

      const feeInfo = formatStudioPathFee(leaf, sit, opts);
      const centerX = (pipeLeft + pipeRight) / 2;
      const feeColor = feeInfo.unspendable
        ? '#fca5a5'
        : (feeInfo.feePct >= 10
            ? '#fcd34d'
            : (leaf.hasShrincs && sit.stateLost ? '#c4b5fd' : '#6ee7b7'));

      pathsSvg += `
        <text x="${centerX}" y="${blockY - 11}" text-anchor="middle" fill="#cbd5e1" font-size="11" font-weight="600">
          Spend Path ${i + 1}: ${esc(leaf.name)} · <tspan fill="${feeColor}" font-family="monospace">${esc(feeInfo.primary)}</tspan>${feeInfo.detail ? ` <tspan fill="#94a3b8" font-size="10" font-family="monospace"> · ${esc(feeInfo.detail)}</tspan>` : ''}
        </text>
      `;

      pathsSvg += `<g class="studio-node-clickable" ${walkAttr}="${esc(leaf.id)}">`;
      pathsSvg += `<rect x="${blockX}" y="${blockY}" width="${blockW}" height="${blockH}" rx="12" fill="${outerFill}" stroke="${outerStroke}" stroke-width="2"/>`;

      cells.forEach((c, cIdx) => {
        const cx = blockX + cIdx * cellW;
        const cellMidX = cx + cellW / 2;

        let tintFill = 'transparent';
        let statusCol = '#94a3b8';
        if (c.status === 'cracked') { tintFill = 'rgba(239, 68, 68, 0.14)'; statusCol = '#fca5a5'; }
        else if (c.status === 'holding') { tintFill = 'rgba(16, 185, 129, 0.14)'; statusCol = '#6ee7b7'; }
        else if (c.status === 'tripped') { tintFill = 'rgba(6, 182, 212, 0.14)'; statusCol = '#67e8f9'; }
        else if (c.status === 'waiting') { tintFill = 'rgba(245, 158, 11, 0.13)'; statusCol = '#fde68a'; }
        else if (isSelected) { statusCol = '#6ee7b7'; }

        if (tintFill !== 'transparent') {
          pathsSvg += `<rect x="${cx + 2}" y="${blockY + 2}" width="${cellW - 4}" height="${blockH - 4}" rx="10" fill="${tintFill}"/>`;
        }

        if (cIdx > 0) {
          pathsSvg += `<line x1="${cx}" y1="${blockY + 8}" x2="${cx}" y2="${blockY + blockH - 8}" stroke="${outerStroke}" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.8"/>`;
          pathsSvg += `<rect x="${cx - 14}" y="${y - 9}" width="28" height="18" rx="5" fill="#090d13" stroke="${outerStroke}" stroke-width="1"/>`;
          pathsSvg += `<text x="${cx}" y="${y + 3}" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-family="monospace" font-weight="700">AND</text>`;
        }

        const titleFontSize = cells.length >= 4 ? '10' : (cells.length === 3 ? '11.2' : '12');
        pathsSvg += `
          <text x="${cellMidX}" y="${blockY + 22}" text-anchor="middle" fill="#f1f5f9" font-size="${titleFontSize}" font-weight="700">${esc(c.title)}</text>
          <text x="${cellMidX}" y="${blockY + 41}" text-anchor="middle" fill="${statusCol}" font-size="9.3" font-family="monospace" font-weight="700">${esc(c.statusText)}</text>
          <text x="${cellMidX}" y="${blockY + 59}" text-anchor="middle" fill="${c.subColor}" font-size="9.1" font-weight="600">${esc(c.subTag)}</text>
        `;
      });

      const pillW = Math.min(blockW - 10, Math.max(124, pillText.length * 6.2 + 18));
      pathsSvg += `
        <rect x="${centerX - pillW / 2}" y="${blockY + blockH - 9}" width="${pillW}" height="18" rx="9" fill="${pillBg}" stroke="${outerStroke}" stroke-width="1"/>
        <text x="${centerX}" y="${blockY + blockH + 3}" text-anchor="middle" fill="${pillFg}" font-size="8.6" font-family="monospace" font-weight="700">${esc(pillText)}</text>
      `;
      pathsSvg += `</g>`;
    });

    // Right-side Outcome Box(es): Single SPEND box normally; Dual (YOU vs ATTACKER) boxes during any attack!
    let rightBoxesSvg = '';
    if (!isAttack) {
      const col = anyOwnerSpend ? '#10b981' : '#ef4444';
      const fill = anyOwnerSpend ? '#101826' : '#281015';
      const title = anyOwnerSpend ? 'YOU SPEND' : 'LOCKED';
      const sub = anyOwnerSpend ? `${spendableCount} path${spendableCount === 1 ? '' : 's'} open` : 'No path';
      const subCol = anyOwnerSpend ? '#94a3b8' : '#fca5a5';
      rightBoxesSvg = `
        <rect x="${endX}" y="${midY - 36}" width="118" height="72" rx="14" fill="${fill}" stroke="${col}" stroke-width="2"/>
        <text x="${endX + 59}" y="${midY - 4}" text-anchor="middle" fill="${col}" font-size="11" font-weight="700">${title}</text>
        <text x="${endX + 59}" y="${midY + 14}" text-anchor="middle" fill="${subCol}" font-size="9.5">${sub}</text>
      `;
    } else {
      const oCol = anyOwnerSpend ? '#10b981' : '#ef4444';
      const oFill = anyOwnerSpend ? '#0d1e18' : '#281015';
      const oTitle = anyOwnerSpend ? 'YOU: SPENDABLE' : 'LOCKED';
      const oSub = anyOwnerSpend ? `${spendableCount} safe path${spendableCount === 1 ? '' : 's'}` : 'No path';
      const oSubCol = anyOwnerSpend ? '#94a3b8' : '#fca5a5';

      const aCol = anyBreached ? '#ef4444' : '#10b981';
      const aFill = anyBreached ? '#281015' : '#0b2019';
      const aTitle = anyBreached ? 'ATTACKER: STEALS!' : 'ATTACKER: BLOCKED';
      const aSub = anyBreached ? 'Weak path breached' : 'All attacks stopped';

      rightBoxesSvg = `
        <rect x="${endX}" y="${ownerTargetY - 31}" width="122" height="62" rx="12" fill="${oFill}" stroke="${oCol}" stroke-width="2"/>
        <text x="${endX + 61}" y="${ownerTargetY - 4}" text-anchor="middle" fill="${oCol}" font-size="10" font-weight="700">${oTitle}</text>
        <text x="${endX + 61}" y="${ownerTargetY + 13}" text-anchor="middle" fill="${oSubCol}" font-size="9.2">${oSub}</text>

        <rect x="${endX}" y="${attackTargetY - 31}" width="122" height="62" rx="12" fill="${aFill}" stroke="${aCol}" stroke-width="2"/>
        <text x="${endX + 61}" y="${attackTargetY - 4}" text-anchor="middle" fill="${aCol}" font-size="10" font-weight="700">${aTitle}</text>
        <text x="${endX + 61}" y="${attackTargetY + 13}" text-anchor="middle" fill="${anyBreached ? '#fca5a5' : '#94a3b8'}" font-size="9.2">${aSub}</text>
      `;
    }

    // Clean HTML legend bar above the SVG so it never overlaps Path 1's title
    const legendHtml = `
      <div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap;padding:2px 4px 10px;border-bottom:1px solid var(--border);margin-bottom:10px;font-size:12px;">
        <span style="display:inline-flex;align-items:center;gap:8px;color:#a7f3d0;font-weight:600;">
          <svg width="26" height="8" viewBox="0 0 26 8" aria-hidden="true"><line x1="0" y1="4" x2="26" y2="4" stroke="#10b981" stroke-width="3" stroke-dasharray="6 4"/></svg>
          Your Spend Pipe
        </span>
        ${isAttack ? `
          <span style="display:inline-flex;align-items:center;gap:8px;color:#fca5a5;font-weight:600;">
            <svg width="26" height="8" viewBox="0 0 26 8" aria-hidden="true"><line x1="0" y1="4" x2="26" y2="4" stroke="#ef4444" stroke-width="3" stroke-dasharray="6 4"/></svg>
            Attacker Pipe (stops at green shield bar when blocked)
          </span>
        ` : `
          <span class="text-muted">Click any open Spend Path to preview spending through it</span>
        `}
      </div>
    `;

    const coinSats = Math.max(1000, Math.round((parseFloat(coinBtc) || 0.1) * 1e8));
    const coinBtcLabel = `${M.formatBtcTrim(coinSats)} BTC`;
    const coinUsdLabel = M.formatUsd(coinSats);

    return `
      ${showCallout ? `
        <div class="callout" style="font-size:12.5px;">
          <strong>How Spend Paths Work:</strong> Each branch is an alternative <strong>Spend Path (OR)</strong>. When a block is split by a <strong>dotted AND divider</strong>, it’s a <strong>Hybrid path</strong> (all sides required together in 1 transaction).
          ${isAttack ? ' Top <strong class="text-emerald">green pipe</strong> shows whether <strong>you</strong> can still spend; bottom <strong class="text-rose">red pipe</strong> shows whether an <strong>attacker</strong> is blocked or breaks through.' : ''}
        </div>
      ` : ''}
      <div class="svg-stage">
        ${legendHtml}
        <svg viewBox="0 0 ${svgW} ${svgH}" class="studio-svg" role="img" aria-label="Spend paths diagram">
          ${pathsSvg}
          <rect x="12" y="${midY - 38}" width="100" height="76" rx="14" fill="#101826" stroke="#f7931a" stroke-width="2"/>
          <text x="62" y="${midY - 12}" text-anchor="middle" fill="#f7931a" font-size="10.5" font-weight="700">${esc(coinLabel)}</text>
          <text x="62" y="${midY + 6}" text-anchor="middle" fill="#f1f5f9" font-size="11" font-family="monospace" font-weight="700">${esc(coinBtcLabel)}</text>
          <text x="62" y="${midY + 22}" text-anchor="middle" fill="#94a3b8" font-size="9.5">${esc(coinUsdLabel)}</text>
          ${rightBoxesSvg}
        </svg>
      </div>
    `;
  }

  function renderStudioView() {
    const s = wallet.state;
    const sit = ui.studioSituation;
    const isCustom = ui.studioPreset === 'custom';
    const normalActive = isStudioNormal(sit);

    const vault = C.buildCustomP2MRVault({
      network: s.network,
      seedPhrase: s.seedPhrase,
      keyIndex: 99,
      doors: ui.studioDoors
    });

    if (!vault.leaves.some((l) => l.id === ui.studioActiveDoorId)) {
      ui.studioActiveDoorId = vault.leaves[0].id;
    }

    const lensHtml = ui.studioLens === 'doors'
      ? renderStudioDoorsLens(vault, sit)
      : renderStudioFlowLens(vault, sit);

    const currentRecipeTitle = isCustom
      ? `Custom Vault (${ui.studioDoors.length} Spend Path${ui.studioDoors.length === 1 ? '' : 's'})`
      : STUDIO_PRESETS[ui.studioPreset].label;
    const currentRecipeDesc = isCustom
      ? 'Your custom mix of Spend Paths (OR), Hybrid stacked locks (AND), and Tripwires.'
      : STUDIO_PRESETS[ui.studioPreset].desc;

    return `
      <div class="page-header">
        <div>
          <h1 class="page-title">Vault Studio <span class="sim-tag" style="vertical-align:middle;margin-left:6px;">Visual UX Playground</span></h1>
          <p class="page-subtitle">Explore how Bitcoin P2MR Spend Paths, Hybrid locks, and Tripwires work together</p>
        </div>
      </div>

      <!-- 1. Vault Recipe -->
      <section class="studio-section">
        <div class="studio-section-header">
          <h2 class="studio-section-title">
            <span class="studio-step-num">1</span>
            <span>Vault Recipe</span>
          </h2>
          ${!isCustom ? `<button class="btn btn-ghost btn-sm" id="btn-studio-open-custom">✎ Customize This Recipe</button>` : ''}
        </div>

        <div class="recipe-dropdown ${ui.studioRecipeOpen ? 'open' : ''}" id="studio-recipe-dropdown">
          <button type="button" class="recipe-trigger" id="btn-studio-recipe-trigger" aria-expanded="${ui.studioRecipeOpen ? 'true' : 'false'}" aria-haspopup="listbox">
            <div style="min-width:0;">
              <div class="recipe-trigger-title">
                <span>${esc(currentRecipeTitle)}</span>
                <span class="badge ${isCustom ? 'badge-violet' : 'badge-emerald'}">${isCustom ? 'Custom' : `${vault.leaves.length} Paths`}</span>
              </div>
              <div class="recipe-trigger-desc">${esc(currentRecipeDesc)}</div>
            </div>
            <span class="recipe-chevron" aria-hidden="true">
              <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
            </span>
          </button>

          ${ui.studioRecipeOpen ? `
            <div class="recipe-menu" role="listbox">
              ${Object.entries(STUDIO_PRESETS).map(([id, p]) => {
                const sel = ui.studioPreset === id;
                return `
                  <button type="button" class="recipe-option ${sel ? 'selected' : ''}" data-studio-preset="${id}" role="option" aria-selected="${sel ? 'true' : 'false'}">
                    <div>
                      <div class="recipe-option-title">${esc(p.label)}</div>
                      <div class="recipe-option-desc">${esc(p.desc)}</div>
                    </div>
                    <span class="badge ${sel ? 'badge-emerald' : 'badge-slate'}">${sel ? 'Selected' : `${p.doors.length} Paths`}</span>
                  </button>
                `;
              }).join('')}
              <button type="button" class="recipe-option ${isCustom ? 'selected' : ''}" data-studio-preset="custom" role="option" aria-selected="${isCustom ? 'true' : 'false'}">
                <div>
                  <div class="recipe-option-title">✎ Custom Builder</div>
                  <div class="recipe-option-desc">Start from the current paths and freely add/remove Spend Paths (OR), Hybrid locks (AND), and Tripwires.</div>
                </div>
                <span class="badge ${isCustom ? 'badge-violet' : 'badge-slate'}">${isCustom ? 'Selected' : 'Custom'}</span>
              </button>
            </div>
          ` : ''}
        </div>

        ${isCustom ? `
          <div class="custom-builder-bar">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-size:12px;font-weight:600;">Building Blocks: <span class="text-muted" style="font-weight:400;">Spend Paths = OR · Multiple locks on one path = Hybrid (AND)</span></span>
              ${ui.studioDoors.length < 4 ? `<button class="btn btn-secondary btn-sm" id="btn-studio-add-door">+ Add Spend Path (OR)</button>` : ''}
            </div>
            ${ui.studioDoors.map((door, idx) => `
              <div class="custom-door-row">
                <div style="font-size:12.5px;font-weight:600;">Path ${idx + 1}</div>
                <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">
                  <button class="lock-chip ${door.locks.includes('secp256k1') ? 'on' : ''}" data-studio-toggle-lock="${esc(door.id)}:secp256k1">
                    ${door.locks.includes('secp256k1') ? '✓ ' : '+ '}${ui.devMode ? 'OP_CHECKSIG (secp)' : 'Current ECC'}
                  </button>
                  <button class="lock-chip ${door.locks.includes('p521') ? 'on-cyan' : ''}" data-studio-toggle-lock="${esc(door.id)}:p521">
                    ${door.locks.includes('p521') ? '✓ ' : '+ '}${ui.devMode ? 'OP_CHECKSIG_P521' : 'Stronger ECC'}
                  </button>
                  <button class="lock-chip ${door.locks.includes('shrincs') ? 'on-violet' : ''}" data-studio-toggle-lock="${esc(door.id)}:shrincs">
                    ${door.locks.includes('shrincs') ? '✓ ' : '+ '}${ui.devMode ? 'OP_CHECKSHRINCS' : 'Quantum-Proof'}
                  </button>
                  ${(door.locks.includes('secp256k1') || door.locks.includes('p521')) ? `
                    <button class="lock-chip ${door.tripwire ? 'on-cyan' : ''}" data-studio-toggle-tripwire="${esc(door.id)}">
                      ${door.tripwire ? '✓ Tripwire' : '+ Tripwire'}
                    </button>
                  ` : ''}
                  ${ui.studioDoors.length > 1 ? `<button class="btn-icon" style="width:24px;height:24px;font-size:11px;" data-studio-remove-door="${esc(door.id)}" title="Remove path">✕</button>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </section>

      <!-- 2. The Situation -->
      <section class="studio-section">
        <div class="studio-section-header">
          <h2 class="studio-section-title">
            <span class="studio-step-num">2</span>
            <span>The Situation</span>
          </h2>
          <button class="btn ${normalActive ? 'btn-primary' : 'btn-secondary'} btn-sm" id="btn-studio-normal">
            ${normalActive ? '✓ Normal (All Off)' : 'Reset to Normal'}
          </button>
        </div>

        <div class="situation-toggles">
          <label class="sit-toggle ${sit.fastCracked ? 'danger-on' : ''}">
            <input type="checkbox" data-studio-sit="fastCracked" ${sit.fastCracked ? 'checked' : ''} />
            <div>
              <div class="sit-toggle-title">${ui.devMode ? 'secp256k1 Broken' : 'Current ECC Cracked'}</div>
              <div class="sit-toggle-sub">Attacker can forge secp256k1</div>
            </div>
          </label>

          <label class="sit-toggle ${sit.strongerCracked ? 'danger-on' : ''}">
            <input type="checkbox" data-studio-sit="strongerCracked" ${sit.strongerCracked ? 'checked' : ''} />
            <div>
              <div class="sit-toggle-title">${ui.devMode ? 'P-521 Broken' : 'Stronger ECC Cracked'}</div>
              <div class="sit-toggle-sub">Attacker can forge P-521</div>
            </div>
          </label>

          <label class="sit-toggle ${sit.quantumCracked ? 'danger-on' : ''}">
            <input type="checkbox" data-studio-sit="quantumCracked" ${sit.quantumCracked ? 'checked' : ''} />
            <div>
              <div class="sit-toggle-title">${ui.devMode ? 'SHRINCS Broken' : 'Quantum Lock Cracked'}</div>
              <div class="sit-toggle-sub">Attacker can forge SHRINCS</div>
            </div>
          </label>
        </div>

        <div class="situation-toggles situation-toggles-2">
          <label class="sit-toggle ${sit.tripwireTriggered ? 'cyan-on' : ''}">
            <input type="checkbox" data-studio-sit="tripwireTriggered" ${sit.tripwireTriggered ? 'checked' : ''} />
            <div>
              <div class="sit-toggle-title">Tripwire Triggered</div>
              <div class="sit-toggle-sub">Locks off ECC on tripwired paths</div>
            </div>
          </label>

          <label class="sit-toggle ${sit.stateLost ? 'amber-on' : ''}">
            <input type="checkbox" data-studio-sit="stateLost" ${sit.stateLost ? 'checked' : ''} />
            <div>
              <div class="sit-toggle-title">${ui.devMode ? 'SHRINCS Stateless Mode' : 'Device State Lost (Seed Restore)'}</div>
              <div class="sit-toggle-sub">5,777 B stateless vs 324 B stateful</div>
            </div>
          </label>
        </div>

        <div class="situation-fee-grid">
          <div class="situation-fee-row">
            <span class="text-muted" style="font-size:12px;font-weight:600;white-space:nowrap;">Coin Size</span>
            <input type="number" id="studio-coin-input" class="coin-size-input" step="0.001" min="0.0001" value="${esc(ui.studioCoinBtc)}" />
            <span class="mono text-muted" style="font-size:11.5px;">BTC (${M.formatUsd(Math.max(1000, Math.round((parseFloat(ui.studioCoinBtc) || 0.1) * 1e8)))})</span>
            <div style="display:flex;gap:4px;margin-left:auto;flex-wrap:wrap;">
              ${[0.0005, 0.002, 0.01, 0.1, 1].map((amt) => `
                <button type="button" class="coin-preset-btn ${Number(ui.studioCoinBtc) === amt ? 'active' : ''}" data-studio-coin-preset="${amt}">${amt}</button>
              `).join('')}
            </div>
          </div>

          <div class="situation-fee-row" style="flex-wrap:nowrap;">
            <span class="text-muted" style="font-size:12px;font-weight:600;white-space:nowrap;">Fee Rate</span>
            <input type="range" id="studio-fee-slider" min="1" max="100" value="${ui.studioFeeRate}" />
            <span class="mono text-emerald" style="font-size:12px;white-space:nowrap;">${ui.studioFeeRate} sat/vB</span>
          </div>
        </div>
      </section>

      <!-- 3. Visualize -->
      <section class="studio-section">
        <div class="studio-section-header">
          <h2 class="studio-section-title">
            <span class="studio-step-num">3</span>
            <span>Visualize</span>
          </h2>
        </div>

        <div class="studio-lens-bar">
          <button class="lens-btn ${ui.studioLens === 'flow' ? 'active' : ''}" data-studio-lens="flow">
            <div class="lens-btn-title"><span>1. Spend Paths</span><span class="badge badge-emerald">Default</span></div>
            <div class="lens-btn-desc">Each branch is a Spend Path (OR). Dotted dividers inside a block show Hybrid locks (AND) signed together.</div>
          </button>
          <button class="lens-btn ${ui.studioLens === 'doors' ? 'active' : ''}" data-studio-lens="doors">
            <div class="lens-btn-title"><span>2. Vault Doors</span><span class="badge badge-cyan">Cards</span></div>
            <div class="lens-btn-desc">Card breakdown of each Spend Path’s stacked requirements, Tripwire status, and fee.</div>
          </button>
        </div>

        <div class="studio-canvas">
          ${lensHtml}
        </div>
      </section>

      <!-- Live Resulting P2MR Address -->
      <div class="card">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong>Live Vault Address</strong>
          <span class="badge badge-emerald">Updates live with recipe</span>
          ${ui.devMode ? `<span class="badge badge-slate">P2MR v2 · Leaf 0xc0 · Depth ${vault.depth}</span>` : ''}
        </div>
        ${renderCopyAddressBox(vault.address, '10px 0 0')}
      </div>
    `;
  }

  // --- Inspector Modals ---
  function openModal(title, subtitle, bodyHtml) {
    $('#modal-title').textContent = title;
    $('#modal-subtitle').textContent = subtitle;
    $('#modal-body').innerHTML = bodyHtml;
    $('#modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    $('#modal-backdrop').classList.add('hidden');
  }

  function inspectTransaction(txid) {
    const tx = wallet.state.transactions.find((t) => t.txid === txid);
    if (!tx) return;

    const body = `
      <div class="kv-grid">
        <div class="kv-item">
          <div class="kv-label">Amount</div>
          <div class="kv-val mono">${M.formatBtc(tx.amountSats)} BTC <span class="text-muted">(${M.formatUsd(tx.amountSats)})</span></div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Network Fee</div>
          <div class="kv-val mono">${M.formatUsd(tx.feeSats)} <span class="text-muted">(${M.formatSats(tx.feeSats)} sats)</span></div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Lock Used</div>
          <div class="kv-val text-emerald">${esc(tx.spendPathUserLabel || 'Standard Lock')}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Confirmations</div>
          <div class="kv-val mono">${tx.confirmations} block${tx.confirmations === 1 ? '' : 's'} (simulated)</div>
        </div>
      </div>

      <details class="tech-drawer" ${ui.devMode ? 'open' : ''}>
        <summary>Technical &amp; Protocol Details (${tx.vbytes.toLocaleString()} vB · ${tx.sigBytes.toLocaleString()} B sig)</summary>
        <div class="tech-drawer-body">
          <div class="kv-grid">
            <div class="kv-item">
              <div class="kv-label">Virtual Size &amp; Weight</div>
              <div class="kv-val mono">${tx.vbytes.toLocaleString()} vB · ${tx.weight.toLocaleString()} WU</div>
            </div>
            <div class="kv-item">
              <div class="kv-label">Opcode &amp; Leaf Version</div>
              <div class="kv-val mono">${esc(tx.opcodeUsed)} (${esc(tx.leafVersion)})</div>
            </div>
          </div>
          <div>
            <div class="form-label" style="margin-bottom:6px;">Witness Stack</div>
            <div class="witness-stack-list">
              ${(tx.witnessStack || []).map((item, idx) => `<div class="witness-item">[${idx}] ${esc(item)}</div>`).join('')}
            </div>
          </div>
        </div>
      </details>

      <div>
        <div class="form-label" style="margin-bottom:6px;">Destinations</div>
        <div class="witness-stack-list">
          ${(tx.outputs || []).map((o) => `
            <div class="kv-item" style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap;">
              <div style="min-width:0;">
                <div style="font-weight:600;font-size:12.5px;">${esc(o.label)}</div>
                <div class="mono text-muted" style="font-size:11px;word-break:break-all;">${esc(o.address)}</div>
              </div>
              <div class="mono text-emerald" style="font-weight:700;">${M.formatBtcTrim(o.amountSats)} BTC</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    openModal(tx.label, ui.devMode ? `TXID: ${tx.txid}` : `${formatTimeAgo(tx.timestamp)} · Local Simulation`, body);
  }

  function inspectUtxo(utxoId) {
    const u = wallet.state.utxos.find((x) => x.id === utxoId);
    if (!u) return;
    const ev = wallet.evaluateUtxoStatus(u);

    const body = `
      <div class="kv-grid">
        <div class="kv-item">
          <div class="kv-label">Coin Value</div>
          <div class="kv-val mono">${M.formatBtc(u.amountSats)} BTC (${M.formatUsd(u.amountSats)})</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Current Status</div>
          <div class="kv-val"><span class="badge ${ev.badgeClass}">${ui.devMode ? ev.devBadgeLabel : ev.badgeLabel}</span></div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Protection Style</div>
          <div class="kv-val">${esc(typeLabel(u.outputType))}</div>
        </div>
        <div class="kv-item">
          <div class="kv-label">Opt-In Tripwire</div>
          <div class="kv-val">${esc(u.outputType === 'p2mr-pure' ? 'Not Needed (Quantum-Only)' : tripwireShort(u.tripwire))}</div>
        </div>
      </div>

      <div class="callout ${ev.status === 'exposed' ? 'rose' : 'emerald'}" style="font-size:12.5px;">
        ${esc(ev.userReason)}
      </div>

      <details class="tech-drawer" ${ui.devMode ? 'open' : ''}>
        <summary>Under the hood: Script Tree &amp; Output Descriptor</summary>
        <div class="tech-drawer-body">
          ${renderMerkleTreeHtml(u.outputInfo, wallet.state.threatLevel, u.tripwire || 'none')}
          <div>
            <div class="form-label" style="margin-bottom:5px;">Output Descriptor</div>
            <div class="witness-item">${esc(u.outputInfo.descriptor)}</div>
          </div>
        </div>
      </details>
    `;

    openModal(u.label, u.outputInfo.address, body);
  }

  // --- Main Render & Event Binding ---
  function render() {
    syncChrome();
    const root = $('#view-root');
    if (ui.view === 'overview') root.innerHTML = renderOverview();
    else if (ui.view === 'upgrade') root.innerHTML = renderUpgradeWizard();
    else if (ui.view === 'studio') root.innerHTML = renderStudioView();
    else if (ui.view === 'send') root.innerHTML = renderSendView();
    else if (ui.view === 'receive') root.innerHTML = renderReceiveView();
    else if (ui.view === 'utxos') root.innerHTML = renderUtxosView();
    else if (ui.view === 'lab') root.innerHTML = renderLabView();
    bindViewEvents();
  }

  function navigate(view, opts = {}) {
    const { push = true, scroll = true } = opts;
    if (R && R.isFileProtocol && view !== ui.view) {
      window.location.href = R.getHrefForView(view);
      return;
    }
    ui.view = view;
    if (R) {
      document.title = R.getTitleForView(view);
      if (push && window.history && window.history.pushState) {
        const targetHref = R.getHrefForView(view);
        if (window.location.pathname !== targetHref) {
          window.history.pushState({ view }, '', targetHref);
        }
      }
    }
    render();
    if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function bindViewEvents() {
    const root = $('#view-root');

    root.querySelectorAll('[data-nav]').forEach((el) => {
      el.addEventListener('click', () => navigate(el.dataset.nav));
    });

    root.querySelectorAll('[data-copy]').forEach((el) => {
      el.addEventListener('click', () => copyText(el.dataset.copy, 'Address'));
    });

    root.querySelectorAll('[data-copy-box]').forEach((el) => {
      el.addEventListener('click', () => {
        const text = el.dataset.copyBox;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(() => {});
        }
        el.classList.add('copied');
        const iconSlot = el.querySelector('.addr-copy-icon');
        if (iconSlot) iconSlot.innerHTML = ICON_CHECK;
        showToast('Address copied to clipboard');
        clearTimeout(el._copyTimer);
        el._copyTimer = setTimeout(() => {
          el.classList.remove('copied');
          if (iconSlot) iconSlot.innerHTML = ICON_COPY;
        }, 2000);
      });
    });

    root.querySelectorAll('[data-inspect-tx]').forEach((el) => {
      el.addEventListener('click', () => inspectTransaction(el.dataset.inspectTx));
    });

    root.querySelectorAll('[data-inspect-utxo]').forEach((el) => {
      el.addEventListener('click', () => inspectUtxo(el.dataset.inspectUtxo));
    });

    root.querySelectorAll('[data-spend-utxo]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.sendCoinMode = 'manual';
        ui.sendSelectedUtxoIds = [el.dataset.spendUtxo];
        ui.sendSpendPathByUtxo = {};
        const u = wallet.state.utxos.find((x) => x.id === el.dataset.spendUtxo);
        if (u) ui.sendAmountBtc = M.formatBtcTrim(Math.floor(u.amountSats * 0.5));
        navigate('send');
      });
    });

    root.querySelectorAll('[data-quick-upgrade-utxo]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.upgradeSelectedIds = [el.dataset.quickUpgradeUtxo];
        ui.upgradeStep = 2;
        navigate('upgrade');
      });
    });

    // Upgrade wizard events
    root.querySelectorAll('[data-wizard-step]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.upgradeStep = Number(el.dataset.wizardStep);
        render();
      });
    });

    const chkProt = $('#chk-include-protected');
    if (chkProt) {
      chkProt.addEventListener('change', (e) => {
        ui.upgradeIncludeProtected = e.target.checked;
        render();
      });
    }

    root.querySelectorAll('[data-toggle-upgrade-utxo]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.toggleUpgradeUtxo;
        if (ui.upgradeSelectedIds.includes(id)) {
          ui.upgradeSelectedIds = ui.upgradeSelectedIds.filter((x) => x !== id);
        } else {
          ui.upgradeSelectedIds.push(id);
        }
        render();
      });
    });

    root.querySelectorAll('[data-upgrade-target]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.upgradeTargetType = el.dataset.upgradeTarget;
        if (ui.upgradeTargetType === 'p2mr-p521-shrincs' && ui.upgradeTripwire === 'secp256k1') {
          ui.upgradeTripwire = 'all-ecc';
        }
        render();
      });
    });

    root.querySelectorAll('[data-upgrade-tripwire]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.upgradeTripwire = el.dataset.upgradeTripwire;
        render();
      });
    });

    ['#upgrade-fee-slider-2', '#upgrade-fee-slider-4'].forEach((sel) => {
      const slider = $(sel);
      if (slider) {
        slider.addEventListener('input', (e) => {
          ui.upgradeFeeRate = Number(e.target.value);
          render();
        });
      }
    });

    const btnExecUpgrade = $('#btn-execute-upgrade');
    if (btnExecUpgrade) {
      btnExecUpgrade.addEventListener('click', () => {
        try {
          const tx = wallet.upgradeUtxosToP2MR({
            utxoIds: ui.upgradeSelectedIds,
            targetOutputType: ui.upgradeTargetType,
            tripwire: ui.upgradeTripwire,
            feeRate: ui.upgradeFeeRate
          });
          ui.upgradeSelectedIds = [];
          ui.upgradeStep = 1;
          showToast(`Protected! Moved to ${M.OUTPUT_TYPE_META[ui.upgradeTargetType].userName} (Fee: ${M.formatUsd(tx.feeSats)})`);
          navigate('overview');
          inspectTransaction(tx.txid);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }

    // Send view events
    const renderPreservingInput = (inputId, posStart, posEnd) => {
      render();
      const el = document.getElementById(inputId);
      if (el) {
        el.focus();
        if (typeof posStart === 'number' && el.setSelectionRange) {
          try { el.setSelectionRange(posStart, posEnd); } catch (_) {}
        }
      }
    };

    root.querySelectorAll('[data-send-coin-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.sendCoinMode = el.dataset.sendCoinMode;
        render();
      });
    });

    root.querySelectorAll('[data-send-quick-coins]').forEach((el) => {
      el.addEventListener('click', () => {
        const mode = el.dataset.sendQuickCoins;
        ui.sendCoinMode = 'manual';
        if (mode === 'auto') {
          const amountSats = Math.round((parseFloat(ui.sendAmountBtc) || 0) * 1e8);
          ui.sendSelectedUtxoIds = autoSelectSendUtxos(amountSats);
        } else if (mode === 'legacy') {
          const legacy = wallet.state.utxos.filter((u) => !M.OUTPUT_TYPE_META[u.outputType].isP2MR).map((u) => u.id);
          if (legacy.length) ui.sendSelectedUtxoIds = legacy;
          else showToast('No Standard Bitcoin coins left in this wallet', 'warn');
        } else if (mode === 'all') {
          ui.sendSelectedUtxoIds = wallet.state.utxos.map((u) => u.id);
        }
        render();
      });
    });

    root.querySelectorAll('[data-toggle-send-utxo]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.sendCoinMode = 'manual';
        const id = el.dataset.toggleSendUtxo;
        if (ui.sendSelectedUtxoIds.includes(id)) {
          if (ui.sendSelectedUtxoIds.length > 1) {
            ui.sendSelectedUtxoIds = ui.sendSelectedUtxoIds.filter((x) => x !== id);
          }
        } else {
          ui.sendSelectedUtxoIds.push(id);
        }
        render();
      });
    });

    root.querySelectorAll('[data-send-signing-layout]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.sendSigningLayout = el.dataset.sendSigningLayout;
        render();
      });
    });

    root.querySelectorAll('[data-send-bundle-utxos]').forEach((el) => {
      el.addEventListener('click', () => {
        const ids = el.dataset.sendBundleUtxos.split(',').filter(Boolean);
        const pathId = el.dataset.pathId;
        ids.forEach((id) => { ui.sendSpendPathByUtxo[id] = pathId; });
        render();
      });
    });

    root.querySelectorAll('[data-send-coin-utxo]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.sendSpendPathByUtxo[el.dataset.sendCoinUtxo] = el.dataset.pathId;
        render();
      });
    });

    const sendRecipientEl = $('#send-recipient');
    if (sendRecipientEl) {
      sendRecipientEl.addEventListener('input', (e) => {
        const start = e.target.selectionStart;
        const end = e.target.selectionEnd;
        ui.sendRecipient = e.target.value.trim();
        renderPreservingInput('send-recipient', start, end);
      });
    }

    root.querySelectorAll('[data-preset-recipient]').forEach((el) => {
      el.addEventListener('click', () => {
        const kind = el.dataset.presetRecipient;
        const type = kind === 'p2mr' ? 'p2mr-tri' : 'p2tr';
        ui.sendRecipient = C.buildOutputAddress({
          network: wallet.state.network,
          outputType: type,
          seedPhrase: `preset-${kind}`,
          keyIndex: 7,
          tripwire: 'all-ecc'
        }).address;
        render();
      });
    });

    const sendAmountEl = $('#send-amount');
    if (sendAmountEl) {
      sendAmountEl.addEventListener('input', (e) => {
        ui.sendAmountBtc = e.target.value;
        renderPreservingInput('send-amount');
      });
    }

    const btnMax = $('#btn-send-max');
    if (btnMax) {
      btnMax.addEventListener('click', () => {
        const sel = wallet.state.utxos.filter((u) => ui.sendSelectedUtxoIds.includes(u.id));
        const total = sel.reduce((s, u) => s + u.amountSats, 0);
        const probe = wallet.estimateTransaction({
          utxoIds: ui.sendSelectedUtxoIds,
          spendPathChoice: 'auto',
          spendPathByUtxo: ui.sendSpendPathByUtxo,
          recipientAddr: ui.sendRecipient,
          amountSats: Math.max(1000, total - 1000),
          feeRate: ui.sendFeeRate
        });
        const maxSats = Math.max(0, total - (probe ? probe.feeSats : 1000));
        ui.sendAmountBtc = M.formatBtcTrim(maxSats);
        render();
      });
    }

    root.querySelectorAll('[data-send-fee-preset]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.sendFeeRate = Number(el.dataset.sendFeePreset);
        render();
      });
    });

    const sendFeeSlider = $('#send-fee-slider');
    if (sendFeeSlider) {
      sendFeeSlider.addEventListener('input', (e) => {
        ui.sendFeeRate = Number(e.target.value);
        render();
      });
    }

    const btnBroadcast = $('#btn-broadcast-tx');
    if (btnBroadcast) {
      btnBroadcast.addEventListener('click', () => {
        try {
          const amountSats = Math.round((parseFloat(ui.sendAmountBtc) || 0) * 1e8);
          const tx = wallet.broadcastTransaction({
            utxoIds: ui.sendSelectedUtxoIds,
            spendPathChoice: 'auto',
            spendPathByUtxo: ui.sendSpendPathByUtxo,
            recipientAddr: ui.sendRecipient,
            amountSats,
            feeRate: ui.sendFeeRate,
            changeType: ui.sendChangeType,
            changeTripwire: ui.sendChangeTripwire
          });
          ui.sendSelectedUtxoIds = [];
          ui.sendSpendPathByUtxo = {};
          ui.sendCoinMode = 'auto';
          showToast(`Payment sent via ${tx.spendPathUserLabel} (Fee: ${M.formatUsd(tx.feeSats)})`);
          navigate('overview');
          inspectTransaction(tx.txid);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }

    // Receive view events
    const btnReceiveRecipeTrigger = $('#btn-receive-recipe-trigger');
    if (btnReceiveRecipeTrigger) {
      btnReceiveRecipeTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        ui.receiveRecipeOpen = !ui.receiveRecipeOpen;
        render();
      });
    }

    root.querySelectorAll('[data-receive-family]').forEach((el) => {
      el.addEventListener('click', () => {
        const fam = el.dataset.receiveFamily;
        ui.receiveRecipeOpen = false;
        if (fam === 'pq') {
          ui.receiveType = ui.receiveLastPqType || 'p2mr-tri';
        } else {
          ui.receiveType = ui.receiveLastStdType || 'p2tr';
        }
        render();
      });
    });

    root.querySelectorAll('[data-receive-type]').forEach((el) => {
      el.addEventListener('click', () => {
        const nextType = el.dataset.receiveType;
        ui.receiveType = nextType;
        ui.receiveRecipeOpen = false;
        if (M.OUTPUT_TYPE_META[nextType].isP2MR) ui.receiveLastPqType = nextType;
        else ui.receiveLastStdType = nextType;
        if (ui.receiveType === 'p2mr-p521-shrincs' && ui.receiveTripwire === 'secp256k1') {
          ui.receiveTripwire = 'all-ecc';
        }
        render();
      });
    });

    root.querySelectorAll('[data-receive-tripwire]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.receiveTripwire = el.dataset.receiveTripwire;
        render();
      });
    });

    root.querySelectorAll('[data-receive-deposit-amt]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.receiveDepositBtc = Number(el.dataset.receiveDepositAmt);
        render();
      });
    });

    root.querySelectorAll('[data-receive-walk-door]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.receiveActiveDoorId = el.dataset.receiveWalkDoor;
        render();
      });
    });

    const btnRecvOpenStudio = $('#btn-receive-open-studio');
    if (btnRecvOpenStudio) {
      btnRecvOpenStudio.addEventListener('click', () => {
        const isP2MR = M.OUTPUT_TYPE_META[ui.receiveType].isP2MR;
        const effTw = isP2MR && ui.receiveType !== 'p2mr-pure' && ui.receiveType !== 'p2mr-triple' ? ui.receiveTripwire : 'none';
        const presetMap = {
          'p2mr-hybrid-ecc': effTw !== 'none' ? 'hybrid-and' : 'custom',
          'p2mr-p521-shrincs': effTw !== 'none' ? 'stronger-quantum' : 'custom',
          'p2mr-triple': 'triple-bagged',
          'p2mr-pure': 'cold-quantum'
        };
        ui.studioDoors = buildReceivePreviewDoors(ui.receiveType, effTw).map((d, idx) => ({
          ...d,
          id: `d${idx + 1}`,
          locks: [...d.locks]
        }));
        ui.studioPreset = presetMap[ui.receiveType] || 'custom';
        ui.studioActiveDoorId = ui.studioDoors[0].id;
        ui.studioCoinBtc = ui.receiveDepositBtc || 0.25;
        navigate('studio');
      });
    }

    const recvLabelEl = $('#receive-label');
    if (recvLabelEl) {
      recvLabelEl.addEventListener('input', (e) => {
        const start = e.target.selectionStart;
        const end = e.target.selectionEnd;
        ui.receiveLabel = e.target.value;
        renderPreservingInput('receive-label', start, end);
      });
    }

    const btnGenAddr = $('#btn-generate-addr');
    if (btnGenAddr) {
      btnGenAddr.addEventListener('click', () => {
        const rec = wallet.createReceiveAddress(ui.receiveType, ui.receiveLabel.trim(), ui.receiveTripwire);
        ui.activeReceiveRecord = rec;
        ui.receivePreviewIndex = rec.keyIndex;
        ui.receiveLabel = '';
        showToast(`Generated fresh ${M.OUTPUT_TYPE_META[ui.receiveType].userName} address`);
        render();
      });
    }

    root.querySelectorAll('[data-select-saved-addr]').forEach((el) => {
      el.addEventListener('click', () => {
        const rec = wallet.state.generatedAddresses.find((a) => a.id === el.dataset.selectSavedAddr);
        if (!rec) return;
        ui.activeReceiveRecord = rec;
        ui.receiveType = rec.outputType;
        if (M.OUTPUT_TYPE_META[rec.outputType].isP2MR) ui.receiveLastPqType = rec.outputType;
        else ui.receiveLastStdType = rec.outputType;
        ui.receiveTripwire = rec.tripwire || 'none';
        ui.receivePreviewIndex = rec.keyIndex;
        ui.receiveLabel = '';
        render();
      });
    });

    const btnFaucet = $('#btn-faucet-fund');
    if (btnFaucet) {
      btnFaucet.addEventListener('click', () => {
        const isP2MR = M.OUTPUT_TYPE_META[ui.receiveType].isP2MR;
        const effTw = isP2MR && ui.receiveType !== 'p2mr-pure' && ui.receiveType !== 'p2mr-triple' ? ui.receiveTripwire : 'none';
        let rec = wallet.state.generatedAddresses.find(
          (a) =>
            a.keyIndex === ui.receivePreviewIndex &&
            a.outputType === ui.receiveType &&
            (a.tripwire || 'none') === effTw
        );
        if (!rec) {
          rec = wallet.createReceiveAddress(ui.receiveType, ui.receiveLabel.trim(), effTw);
          ui.activeReceiveRecord = rec;
          ui.receivePreviewIndex = rec.keyIndex;
        }
        const depositSats = Math.round((ui.receiveDepositBtc || 0.25) * 1e8);
        const { tx } = wallet.receiveFaucetFunds(rec, depositSats);
        showToast(`Simulated +${ui.receiveDepositBtc} BTC deposit into ${rec.label}`);
        inspectTransaction(tx.txid);
        render();
      });
    }

    // Coins filter
    root.querySelectorAll('[data-utxo-filter]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.utxoFilter = el.dataset.utxoFilter;
        render();
      });
    });

    // Vault Studio events
    const btnRecipeTrigger = $('#btn-studio-recipe-trigger');
    if (btnRecipeTrigger) {
      btnRecipeTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        ui.studioRecipeOpen = !ui.studioRecipeOpen;
        render();
      });
    }

    root.querySelectorAll('[data-studio-preset]').forEach((el) => {
      el.addEventListener('click', () => {
        const pid = el.dataset.studioPreset;
        ui.studioRecipeOpen = false;
        if (pid === 'custom') {
          ui.studioPreset = 'custom';
          render();
          return;
        }
        const p = STUDIO_PRESETS[pid];
        if (!p) return;
        ui.studioPreset = pid;
        ui.studioDoors = p.doors.map((d) => ({ ...d, locks: [...d.locks] }));
        ui.studioActiveDoorId = ui.studioDoors[0].id;
        render();
      });
    });

    const btnOpenCustom = $('#btn-studio-open-custom');
    if (btnOpenCustom) {
      btnOpenCustom.addEventListener('click', () => {
        ui.studioRecipeOpen = false;
        ui.studioPreset = 'custom';
        render();
      });
    }

    const btnStudioNormal = $('#btn-studio-normal');
    if (btnStudioNormal) {
      btnStudioNormal.addEventListener('click', () => {
        ui.studioSituation = {
          fastCracked: false,
          strongerCracked: false,
          quantumCracked: false,
          tripwireTriggered: false,
          stateLost: false
        };
        render();
      });
    }

    root.querySelectorAll('[data-studio-sit]').forEach((el) => {
      el.addEventListener('change', (e) => {
        const key = el.dataset.studioSit;
        ui.studioSituation[key] = e.target.checked;
        render();
      });
    });

    root.querySelectorAll('[data-studio-lens]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.studioLens = el.dataset.studioLens;
        render();
      });
    });

    root.querySelectorAll('[data-studio-walk-door]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.studioActiveDoorId = el.dataset.studioWalkDoor;
        render();
      });
    });

    const btnAddDoor = $('#btn-studio-add-door');
    if (btnAddDoor) {
      btnAddDoor.addEventListener('click', () => {
        if (ui.studioDoors.length >= 4) return;
        const n = ui.studioDoors.length + 1;
        ui.studioPreset = 'custom';
        ui.studioDoors.push({
          id: `d-${Date.now()}`,
          name: `Custom Path ${n}`,
          locks: ['p521'],
          tripwire: false
        });
        render();
      });
    }

    root.querySelectorAll('[data-studio-remove-door]').forEach((el) => {
      el.addEventListener('click', () => {
        if (ui.studioDoors.length <= 1) return;
        ui.studioPreset = 'custom';
        ui.studioDoors = ui.studioDoors.filter((d) => d.id !== el.dataset.studioRemoveDoor);
        render();
      });
    });

    root.querySelectorAll('[data-studio-toggle-lock]').forEach((el) => {
      el.addEventListener('click', () => {
        const [doorId, lockKind] = el.dataset.studioToggleLock.split(':');
        const door = ui.studioDoors.find((d) => d.id === doorId);
        if (!door) return;
        ui.studioPreset = 'custom';
        if (door.locks.includes(lockKind)) {
          if (door.locks.length === 1) {
            showToast('Each door needs at least one lock', 'warn');
            return;
          }
          door.locks = door.locks.filter((l) => l !== lockKind);
        } else {
          door.locks.push(lockKind);
        }
        render();
      });
    });

    root.querySelectorAll('[data-studio-toggle-tripwire]').forEach((el) => {
      el.addEventListener('click', () => {
        const door = ui.studioDoors.find((d) => d.id === el.dataset.studioToggleTripwire);
        if (!door) return;
        door.tripwire = !door.tripwire;
        ui.studioPreset = 'custom';
        render();
      });
    });

    const studioFeeSlider = $('#studio-fee-slider');
    if (studioFeeSlider) {
      studioFeeSlider.addEventListener('input', (e) => {
        ui.studioFeeRate = Number(e.target.value);
        render();
      });
    }

    const studioCoinInput = $('#studio-coin-input');
    if (studioCoinInput) {
      studioCoinInput.addEventListener('change', (e) => {
        const val = parseFloat(e.target.value);
        if (!Number.isNaN(val) && val > 0) {
          ui.studioCoinBtc = val;
          render();
        }
      });
    }

    root.querySelectorAll('[data-studio-coin-preset]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.studioCoinBtc = Number(el.dataset.studioCoinPreset);
        render();
      });
    });

    // Safety Lab events
    root.querySelectorAll('[data-threat]').forEach((el) => {
      el.addEventListener('click', () => {
        wallet.setThreatLevel(el.dataset.threat);
        showToast(`Emergency test: ${M.THREAT_META[el.dataset.threat].userLabel}`, el.dataset.threat === 'healthy' ? 'success' : 'warn');
      });
    });

    const btnWipeAll = $('#btn-wipe-all-state');
    if (btnWipeAll) {
      btnWipeAll.addEventListener('click', () => {
        wallet.simulateSeedOnlyRestore();
        showToast('Simulated lost phone: switched safely to Emergency Seed Backup mode!', 'warn');
      });
    }

    root.querySelectorAll('[data-wipe-key]').forEach((el) => {
      el.addEventListener('click', () => {
        wallet.simulateSeedOnlyRestore(el.dataset.wipeKey);
        showToast('Device memory wiped — Emergency Seed Backup mode is ready.', 'warn');
      });
    });

    root.querySelectorAll('[data-sweep-stateless]').forEach((el) => {
      el.addEventListener('click', () => {
        try {
          const tx = wallet.sweepStatelessKeyToFreshP2MR(el.dataset.sweepStateless, 5);
          showToast(`Recovered via Emergency Seed Backup → Fresh Low-Fee Vault ready!`);
          inspectTransaction(tx.txid);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    const btnLabReset = $('#btn-lab-reset');
    if (btnLabReset) {
      btnLabReset.addEventListener('click', () => {
        wallet.reset();
        ui.upgradeStep = 1;
        ui.upgradeSelectedIds = [];
        ui.sendSelectedUtxoIds = [];
        ui.sendSpendPathByUtxo = {};
        ui.sendCoinMode = 'auto';
        ui.receivePreviewIndex = null;
        ui.activeReceiveRecord = null;
        showToast('Demo wallet reset to starting coins');
      });
    }

    const btnExport = $('#btn-export-backup');
    if (btnExport) {
      btnExport.addEventListener('click', () => {
        const json = wallet.exportDescriptorBackup();
        openModal(
          'Vault Blueprint Backup',
          'Keep this file alongside your 12-word recovery phrase',
          `
            <div class="callout amber" style="font-size:12.5px;">
              <strong>Why you need both:</strong> Your 12-word phrase backs up your keys, while this Vault Blueprint records which Spend Paths and Tripwire settings protect each coin — so any future wallet can restore everything cleanly.
            </div>
            <pre class="witness-item" style="white-space:pre-wrap;max-height:320px;overflow:auto;">${esc(json)}</pre>
            <button class="btn btn-primary" id="btn-copy-backup">Copy Vault Backup</button>
          `
        );
        const btnCopy = $('#btn-copy-backup');
        if (btnCopy) btnCopy.addEventListener('click', () => copyText(json, 'Vault Backup'));
      });
    }
  }

  // --- Global Chrome Events ---
  function initGlobalEvents() {
    $$('.nav-item, .tab-item, .brand[data-view], .mobile-brand[data-view]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        if (R && R.isFileProtocol) return;
        e.preventDefault();
        navigate(el.dataset.view);
      });
    });

    window.addEventListener('popstate', () => {
      if (!R) return;
      navigate(R.getViewFromLocation(), { push: false });
    });

    if (R) {
      document.title = R.getTitleForView(ui.view);
    }

    $$('.net-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        wallet.setNetwork(btn.dataset.network);
        showToast(`Switched address format to ${btn.dataset.network === 'mainnet' ? 'Mainnet (bc1…)' : 'Testnet (tb1…)'}`);
      });
    });

    $$('.topbar .threat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        wallet.setThreatLevel(btn.dataset.threat);
        showToast(`Emergency test: ${M.THREAT_META[btn.dataset.threat].userLabel}`, btn.dataset.threat === 'healthy' ? 'success' : 'warn');
      });
    });

    const toggleDevMode = () => {
      ui.devMode = !ui.devMode;
      try {
        if (global.localStorage) global.localStorage.setItem('hashcover_dev_mode', ui.devMode ? '1' : '0');
      } catch (_) {}
      showToast(ui.devMode ? 'Developer Details ON (showing P2MR, curves & vBytes)' : 'Plain-Language Mode ON');
      render();
    };

    const devCheckbox = $('#dev-mode-toggle');
    if (devCheckbox) devCheckbox.addEventListener('change', toggleDevMode);
    const mobDevBtn = $('#btn-mobile-dev-toggle');
    if (mobDevBtn) mobDevBtn.addEventListener('click', toggleDevMode);

    $('#btn-banner-open-lab').addEventListener('click', () => navigate('lab'));
    $('#btn-banner-reset-threat').addEventListener('click', () => {
      wallet.setThreatLevel('healthy');
      showToast('Returned to Normal operation');
    });

    $('#btn-reset-demo').addEventListener('click', () => {
      wallet.reset();
      ui.upgradeStep = 1;
      ui.upgradeSelectedIds = [];
      ui.sendSelectedUtxoIds = [];
      ui.sendSpendPathByUtxo = {};
      ui.sendCoinMode = 'auto';
      ui.activeReceiveRecord = null;
      showToast('Demo wallet reset to starting coins');
    });

    $('#modal-close').addEventListener('click', closeModal);
    $('#modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal();
        if (ui.studioRecipeOpen || ui.receiveRecipeOpen) {
          ui.studioRecipeOpen = false;
          ui.receiveRecipeOpen = false;
          render();
        }
      }
    });

    document.addEventListener('click', (e) => {
      let changed = false;
      if (ui.studioRecipeOpen && !e.target.closest('#studio-recipe-dropdown')) {
        ui.studioRecipeOpen = false;
        changed = true;
      }
      if (ui.receiveRecipeOpen && !e.target.closest('#receive-recipe-dropdown')) {
        ui.receiveRecipeOpen = false;
        changed = true;
      }
      if (changed) render();
    });

    wallet.subscribe(() => render());
  }

  initGlobalEvents();
  render();
})(window);

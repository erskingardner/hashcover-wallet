// Hash Cover Wallet — Shared App Shell & Subpage Router
// Renders the shared navigation chrome for every static subpage (/, /upgrade/, /vault/, /send/, /receive/, /coins/, /lab/)

(function (global) {
  'use strict';

  const ROUTES = {
    overview: { slug: '', title: 'Hash Cover Wallet — Quantum-Ready Bitcoin UX Prototype' },
    upgrade: { slug: 'upgrade', title: 'Upgrade Coins — Hash Cover Wallet' },
    studio: { slug: 'vault', title: 'Vault Studio — Hash Cover Wallet' },
    send: { slug: 'send', title: 'Send — Hash Cover Wallet' },
    receive: { slug: 'receive', title: 'Receive — Hash Cover Wallet' },
    utxos: { slug: 'coins', title: 'My Coins — Hash Cover Wallet' },
    lab: { slug: 'lab', title: 'Safety Lab — Hash Cover Wallet' }
  };

  const SLUG_TO_VIEW = {
    '': 'overview',
    'home': 'overview',
    'upgrade': 'upgrade',
    'vault': 'studio',
    'studio': 'studio',
    'send': 'send',
    'receive': 'receive',
    'coins': 'utxos',
    'utxos': 'utxos',
    'lab': 'lab'
  };

  function resolveSiteRoot(href, baseAttr) {
    const u = new URL(href);
    if (u.protocol === 'file:') {
      const rootUrl = new URL(baseAttr || './', u).href;
      return rootUrl.endsWith('/') ? rootUrl : `${rootUrl}/`;
    }
    let p = u.pathname;
    if (p.endsWith('/index.html')) {
      p = p.slice(0, -'index.html'.length);
    }
    if (baseAttr === '../') {
      p = p.replace(/\/+$/, '');
      const lastSlash = p.lastIndexOf('/');
      p = lastSlash >= 0 ? p.slice(0, lastSlash + 1) : '/';
    } else if (!p.endsWith('/')) {
      p += '/';
    }
    return p;
  }

  const body = document.body;
  const baseAttr = (body && body.dataset && body.dataset.base) || './';
  const initialPageAttr = (body && body.dataset && body.dataset.page) || 'overview';
  const isFileProtocol = window.location.protocol === 'file:';
  const siteRoot = resolveSiteRoot(window.location.href, baseAttr);

  function getHrefForView(viewId) {
    const route = ROUTES[viewId] || ROUTES.overview;
    if (isFileProtocol) {
      return route.slug ? `${siteRoot}${route.slug}/index.html` : `${siteRoot}index.html`;
    }
    return route.slug ? `${siteRoot}${route.slug}/` : siteRoot;
  }

  function getViewFromLocation() {
    if (isFileProtocol) {
      return ROUTES[initialPageAttr] ? initialPageAttr : 'overview';
    }
    let rel = window.location.pathname;
    if (rel.startsWith(siteRoot)) {
      rel = rel.slice(siteRoot.length);
    }
    rel = rel.replace(/^\/+|\/+$/g, '').replace(/\/?index\.html$/i, '');
    const seg = rel.split('/')[0].toLowerCase();
    if (Object.prototype.hasOwnProperty.call(SLUG_TO_VIEW, seg)) {
      return SLUG_TO_VIEW[seg];
    }
    return ROUTES[initialPageAttr] ? initialPageAttr : 'overview';
  }

  function getInitialView() {
    if (ROUTES[initialPageAttr]) return initialPageAttr;
    return getViewFromLocation();
  }

  function getTitleForView(viewId) {
    return (ROUTES[viewId] || ROUTES.overview).title;
  }

  global.HashCoverRoutes = {
    ROUTES,
    SLUG_TO_VIEW,
    siteRoot,
    isFileProtocol,
    resolveSiteRoot,
    getHrefForView,
    getViewFromLocation,
    getInitialView,
    getTitleForView
  };

  const activeView = getInitialView();
  const rootEl = document.getElementById('app-root');
  if (!rootEl) return;

  const isActive = (v) => (v === activeView ? ' active' : '');
  const ariaCurr = (v) => (v === activeView ? ' aria-current="page"' : '');

  rootEl.innerHTML = `
  <div class="app-shell">
    <!-- Desktop Sidebar Navigation -->
    <aside class="sidebar" aria-label="Desktop wallet navigation">
      <a class="brand" href="${getHrefForView('overview')}" data-view="overview">
        <div class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="36" height="36" rx="9" fill="url(#hcGrad)" />
            <path d="M18 7L27 12V20.5C27 25.2 23.1 28.4 18 30C12.9 28.4 9 25.2 9 20.5V12L18 7Z" stroke="#04150e" stroke-width="2.2" fill="rgba(255,255,255,0.18)" />
            <path d="M14 18.5L16.8 21.2L22.5 15.2" stroke="#04150e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
            <defs>
              <linearGradient id="hcGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                <stop stop-color="#10b981" />
                <stop offset="1" stop-color="#059669" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <div class="brand-text">
          <div class="brand-name">Hash Cover Wallet</div>
          <div class="brand-sub" id="brand-sub-text">Quantum-Ready Bitcoin</div>
        </div>
      </a>

      <nav class="nav-list">
        <a class="nav-item${isActive('overview')}" href="${getHrefForView('overview')}" data-view="overview"${ariaCurr('overview')}>
          <span class="nav-icon" aria-hidden="true">
            <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg>
          </span>
          <span>Home</span>
        </a>
        <a class="nav-item${isActive('upgrade')}" href="${getHrefForView('upgrade')}" data-view="upgrade"${ariaCurr('upgrade')}>
          <span class="nav-icon" aria-hidden="true">
            <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
          </span>
          <span>Upgrade Coins</span>
          <span class="nav-pill" id="nav-legacy-count">3</span>
        </a>
        <a class="nav-item${isActive('studio')}" href="${getHrefForView('studio')}" data-view="studio"${ariaCurr('studio')}>
          <span class="nav-icon" aria-hidden="true">
            <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="8.5" y="14" width="7" height="7" rx="1.5"/><path d="M6.5 10v2.5h11V10"/><path d="M12 12.5V14"/></svg>
          </span>
          <span>Vault Studio</span>
          <span class="nav-pill studio">New</span>
        </a>
        <a class="nav-item${isActive('send')}" href="${getHrefForView('send')}" data-view="send"${ariaCurr('send')}>
          <span class="nav-icon" aria-hidden="true">
            <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>
          </span>
          <span>Send</span>
        </a>
        <a class="nav-item${isActive('receive')}" href="${getHrefForView('receive')}" data-view="receive"${ariaCurr('receive')}>
          <span class="nav-icon" aria-hidden="true">
            <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>
          </span>
          <span>Receive</span>
        </a>
        <a class="nav-item${isActive('utxos')}" href="${getHrefForView('utxos')}" data-view="utxos"${ariaCurr('utxos')}>
          <span class="nav-icon" aria-hidden="true">
            <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9h4a2 2 0 0 1 0 4h-4V9zm0 4h4.5a2 2 0 0 1 0 4H9.5v-4z"/></svg>
          </span>
          <span>My Coins</span>
          <span class="nav-pill" id="nav-utxo-count">7</span>
        </a>
        <a class="nav-item${isActive('lab')}" href="${getHrefForView('lab')}" data-view="lab"${ariaCurr('lab')}>
          <span class="nav-icon" aria-hidden="true">
            <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v6.5L4.5 18a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 9.5V3"/></svg>
          </span>
          <span>Safety Lab</span>
          <span class="nav-pill warn hidden" id="nav-state-warn">!</span>
        </a>
      </nav>

      <div class="sidebar-footer">
        <label class="dev-toggle-row" title="Show Bitcoin protocol terms like P2MR, SHRINCS, P-521, vBytes, and script opcodes">
          <div>
            <div class="dev-toggle-title">Developer Details</div>
            <div class="dev-toggle-sub">Show P2MR, curves &amp; vBytes</div>
          </div>
          <span class="mini-switch">
            <input type="checkbox" id="dev-mode-toggle" />
            <span class="mini-slider"></span>
          </span>
        </label>

        <button id="btn-reset-demo" class="btn btn-ghost btn-sm full-width" title="Restore initial sample coins">
          Reset Demo Wallet
        </button>
      </div>
    </aside>

    <!-- Main Content Column -->
    <div class="main-column">
      <!-- Responsive Header / Topbar -->
      <header class="topbar">
        <div class="topbar-left">
          <a class="mobile-brand" href="${getHrefForView('overview')}" data-view="overview">
            <div class="brand-mark-sm" aria-hidden="true">
              <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="36" height="36" rx="9" fill="#10b981" />
                <path d="M18 7L27 12V20.5C27 25.2 23.1 28.4 18 30C12.9 28.4 9 25.2 9 20.5V12L18 7Z" stroke="#04150e" stroke-width="2.4" fill="rgba(255,255,255,0.2)" />
                <path d="M14 18.5L16.8 21.2L22.5 15.2" stroke="#04150e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </div>
            <span class="mobile-brand-title">Hash Cover Wallet</span>
          </a>

          <div class="topbar-mobile-controls">
            <div class="network-switch" role="group" aria-label="Bitcoin Network">
              <button class="net-btn active" data-network="signet">
                <span class="dot dot-emerald"></span>
                <span>Testnet</span>
              </button>
              <button class="net-btn" data-network="mainnet">
                <span class="dot dot-btc"></span>
                <span>Mainnet</span>
              </button>
            </div>

            <button class="dev-pill-btn mobile-only" id="btn-mobile-dev-toggle" title="Toggle Developer Protocol Details">
              Dev: Off
            </button>
          </div>
          <div class="block-pill mono desktop-only hidden" id="topbar-block">Block #248,912</div>
        </div>

        <div class="topbar-right">
          <!-- 4-Stage Plain-Language Emergency Simulator -->
          <div class="threat-seg" role="group" aria-label="Quantum Scenario Simulator">
            <span class="threat-seg-label desktop-only">Simulate:</span>
            <button class="threat-btn active" data-threat="healthy" title="Normal Bitcoin operation (today's reality)">
              <span class="dot dot-emerald"></span>Normal
            </button>
            <button class="threat-btn" data-threat="secret-attack" title="Hypothetical secret attack BEFORE any tripwire activates">
              <span class="dot dot-amber"></span>Secret Attack
            </button>
            <button class="threat-btn" data-threat="secp256k1-broken" title="Hypothetical compromise proven and standard tripwire triggered">
              <span class="dot dot-cyan"></span>Tripwire Triggered
            </button>
            <button class="threat-btn" data-threat="all-ecc-broken" title="Hypothetical full ECC compromise and all tripwires triggered">
              <span class="dot dot-rose"></span>All Tripwires
            </button>
          </div>
        </div>
      </header>

      <!-- Live Emergency Simulation Banner -->
      <div id="threat-banner" class="threat-banner hidden" role="alert">
        <div class="threat-banner-content">
          <div class="threat-banner-title" id="threat-banner-title"></div>
          <p class="threat-banner-desc" id="threat-banner-desc"></p>
        </div>
        <div class="threat-banner-actions">
          <button class="btn btn-sm btn-secondary" id="btn-banner-open-lab">See What’s Protected</button>
          <button class="btn btn-sm btn-danger-outline" id="btn-banner-reset-threat">End Simulation</button>
        </div>
      </div>

      <!-- Active View Container -->
      <main id="view-root" class="view-root" tabindex="-1"></main>
    </div>
  </div>

  <!-- Mobile Native Bottom Tab Bar -->
  <nav class="mobile-tabbar" aria-label="Mobile wallet navigation">
    <a class="tab-item${isActive('overview')}" href="${getHrefForView('overview')}" data-view="overview"${ariaCurr('overview')}>
      <span class="tab-icon" aria-hidden="true">
        <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg>
      </span>
      <span class="tab-label">Home</span>
    </a>
    <a class="tab-item${isActive('upgrade')}" href="${getHrefForView('upgrade')}" data-view="upgrade"${ariaCurr('upgrade')}>
      <span class="tab-icon" aria-hidden="true">
        <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
      </span>
      <span class="tab-label">Upgrade</span>
      <span class="tab-badge slate" id="mtab-legacy-count">3</span>
    </a>
    <a class="tab-item${isActive('studio')}" href="${getHrefForView('studio')}" data-view="studio"${ariaCurr('studio')}>
      <span class="tab-icon" aria-hidden="true">
        <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="8.5" y="14" width="7" height="7" rx="1.5"/><path d="M6.5 10v2.5h11V10"/><path d="M12 12.5V14"/></svg>
      </span>
      <span class="tab-label">Vault</span>
    </a>
    <a class="tab-item${isActive('send')}" href="${getHrefForView('send')}" data-view="send"${ariaCurr('send')}>
      <span class="tab-icon" aria-hidden="true">
        <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>
      </span>
      <span class="tab-label">Send</span>
    </a>
    <a class="tab-item${isActive('receive')}" href="${getHrefForView('receive')}" data-view="receive"${ariaCurr('receive')}>
      <span class="tab-icon" aria-hidden="true">
        <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>
      </span>
      <span class="tab-label">Receive</span>
    </a>
    <a class="tab-item${isActive('lab')}" href="${getHrefForView('lab')}" data-view="lab"${ariaCurr('lab')}>
      <span class="tab-icon" aria-hidden="true">
        <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v6.5L4.5 18a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 9.5V3"/></svg>
      </span>
      <span class="tab-label">Safety Lab</span>
      <span class="tab-badge warn hidden" id="mtab-state-warn">!</span>
    </a>
  </nav>

  <!-- Inspector Modal (Bottom Sheet on Mobile, Centered Dialog on Desktop) -->
  <div id="modal-backdrop" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div class="modal-card">
      <div class="modal-sheet-handle"></div>
      <div class="modal-header">
        <div>
          <h2 id="modal-title" class="modal-title">Details</h2>
          <div id="modal-subtitle" class="modal-subtitle mono"></div>
        </div>
        <button id="modal-close" class="btn-icon" aria-label="Close modal">✕</button>
      </div>
      <div id="modal-body" class="modal-body"></div>
    </div>
  </div>

  <!-- Toast Container -->
  <div id="toast-container" class="toast-container" aria-live="polite"></div>
  `;
})(window);

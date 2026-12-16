// Hash Cover Wallet State, Protection Upgrade Engine & Safety Switch Simulator
// Maps plain-language user concepts cleanly onto P2MR (BIP-360), SHRINCS (BIP-363), P-521, and Opt-In Tripwires

(function (global) {
  'use strict';

  const STORAGE_KEY = 'hashcover_wallet_state_v6';
  const BTC_USD_PRICE = 96400;

  // Unbalanced XMSS-style stateful SHRINCS signature size curve (bytes)
  const STATEFUL_SIG_CURVE = [
    324, 548, 548, 548, 868, 868, 1220, 1220,
    1604, 1604, 2020, 2532, 3108, 3748, 4190, 4619
  ];
  const STATELESS_SIG_BYTES = 5777;
  const P521_SIG_BYTES = 132;
  const SCHNORR_SIG_BYTES = 64;
  const ECDSA_SIG_BYTES = 72;

  const OUTPUT_TYPE_META = {
    'p2mr-hybrid-ecc': {
      id: 'p2mr-hybrid-ecc',
      userName: 'Hybrid ECC + Quantum',
      userBadge: 'Hybrid ECC + Quantum',
      devName: 'P2MR Hybrid ECC + SHRINCS ((secp256k1 ∧ P-521) ∨ SHRINCS)',
      devBadge: 'P2MR v2 · Hybrid ECC',
      compactName: 'Hybrid ECC + Quantum',
      badge: 'Hybrid ECC + Quantum',
      witnessVersion: 2,
      isP2MR: true,
      accent: '#10b981',
      feeTier: 'Low everyday fees (both ECC curves together), plus Quantum Path fallback',
      userSummary: 'Path 1 requires both Current ECC and Stronger ECC together (with optional Tripwire), paired with a Quantum Path fallback.',
      devSummary: 'Witness v2 P2MR (leaf 0xc0): Leaf 1 = OP_CHECKSIGVERIFY (secp256k1) + OP_CHECKSIG_P521 (P-521); Leaf 2 = OP_CHECKSHRINCS.'
    },
    'p2mr-triple': {
      id: 'p2mr-triple',
      userName: 'Triple-Bagged',
      userBadge: 'Triple-Bagged',
      devName: 'P2MR Triple-Bagged (secp256k1 ∧ P-521 ∧ SHRINCS)',
      devBadge: 'P2MR v2 · Triple Hybrid',
      compactName: 'Triple-Bagged',
      badge: 'Triple-Bagged',
      witnessVersion: 2,
      isP2MR: true,
      accent: '#8b5cf6',
      feeTier: 'Requires all 3 locks together on every spend — survives any 1 or 2 breaks',
      userSummary: 'Single Spend Path requiring Current ECC, Stronger ECC, and Quantum-Proof signed together. Even if ECC or Quantum breaks, your vault still holds.',
      devSummary: 'Single-leaf Witness v2 P2MR (leaf 0xc0) requiring secp256k1 + P-521 + SHRINCS signatures simultaneously.'
    },
    'p2mr-tri': {
      id: 'p2mr-tri',
      userName: 'Balanced Protection',
      userBadge: 'Quantum-Ready',
      devName: 'P2MR Tri-Path (secp256k1 + P-521 + SHRINCS)',
      devBadge: 'P2MR v2 · 3-Leaf',
      compactName: 'Balanced Protection',
      badge: 'Quantum-Ready',
      witnessVersion: 2,
      isP2MR: true,
      accent: '#10b981',
      feeTier: 'Lowest fees today, with two stronger backup locks built in',
      userSummary: 'Best for most people. Keeps your everyday fees as low as standard Bitcoin today, while adding both Stronger ECC and a Quantum-Proof backup lock underneath.',
      devSummary: 'Witness v2 P2MR Merkle root (all leaves version 0xc0) with OP_CHECKSIG (secp256k1, 64 B), OP_CHECKSIG_P521 (P-521, 132 B), and OP_CHECKSHRINCS (SHRINCS, 324–5,777 B).'
    },
    'p2mr-p521-shrincs': {
      id: 'p2mr-p521-shrincs',
      userName: 'Extra-Strong Everyday',
      userBadge: 'Stronger + Quantum',
      devName: 'P2MR Transitional (P-521 + SHRINCS)',
      devBadge: 'P2MR v2 · P-521',
      compactName: 'Extra-Strong Everyday',
      badge: 'Stronger + Quantum',
      witnessVersion: 2,
      isP2MR: true,
      accent: '#06b6d4',
      feeTier: 'Slightly higher everyday fees (~1.3×), drops older standard lock',
      userSummary: 'Retires today’s older standard lock completely. Uses Stronger ECC for affordable everyday spending, backed by a Quantum-Proof lock.',
      devSummary: 'Witness v2 P2MR (leaf version 0xc0) with OP_CHECKSIG_P521 (secp521r1) + OP_CHECKSHRINCS. Zero secp256k1 exposure.'
    },
    'p2mr-secp-shrincs': {
      id: 'p2mr-secp-shrincs',
      userName: 'Simple Hybrid',
      userBadge: 'Standard + Quantum',
      devName: 'P2MR Minimal Hybrid (secp256k1 + SHRINCS)',
      devBadge: 'P2MR v2 · 2-Leaf',
      compactName: 'Simple Hybrid',
      badge: 'Standard + Quantum',
      witnessVersion: 2,
      isP2MR: true,
      accent: '#8b5cf6',
      feeTier: 'Lowest fees today, jumps straight to Quantum-Proof if needed',
      userSummary: 'Simple two-lock setup: keeps today’s lowest-fee lock for normal use and pairs it directly with a Quantum-Proof lock (no middle tier).',
      devSummary: 'Minimal HashCover P2MR tree with secp256k1 (0xc0) + SHRINCS (0xc0), omitting P-521.'
    },
    'p2mr-pure': {
      id: 'p2mr-pure',
      userName: 'Maximum Quantum Vault',
      userBadge: 'Quantum-Only Vault',
      devName: 'P2MR Pure SHRINCS (Zero ECC)',
      devBadge: 'P2MR v2 · PQ Only',
      compactName: 'Maximum Quantum Vault',
      badge: 'Quantum-Only',
      witnessVersion: 2,
      isP2MR: true,
      accent: '#34d399',
      feeTier: 'Higher fees every spend (~2×–10×), zero reliance on older locks',
      userSummary: 'For long-term cold savings you rarely move. Uses only the Quantum-Proof lock — completely immune to any break in older Bitcoin math.',
      devSummary: 'Single-leaf Witness v2 P2MR locked exclusively to SHA-256 SHRINCS (OP_CHECKSHRINCS). Zero ECC surface.'
    },
    'p2tr': {
      id: 'p2tr',
      userName: 'Standard Bitcoin (Taproot)',
      userBadge: 'Standard Bitcoin',
      devName: 'Taproot (Witness v1 Key Path)',
      devBadge: 'P2TR · v1',
      compactName: 'Standard Bitcoin',
      badge: 'Standard Bitcoin',
      witnessVersion: 1,
      isP2MR: false,
      accent: '#94a3b8',
      feeTier: 'Lowest fees today, standard Bitcoin security',
      userSummary: 'Standard modern Bitcoin format—secure today with low fees. Can optionally be upgraded to add a quantum-ready backup lock.',
      devSummary: 'Witness v1 Taproot (bc1p/tb1p) key-path output committing to a tweaked secp256k1 pubkey.'
    },
    'p2wpkh': {
      id: 'p2wpkh',
      userName: 'Standard Bitcoin',
      userBadge: 'Standard Bitcoin',
      devName: 'Native SegWit (Witness v0 ECDSA)',
      devBadge: 'P2WPKH · v0',
      compactName: 'Standard Bitcoin',
      badge: 'Standard Bitcoin',
      witnessVersion: 0,
      isP2MR: false,
      accent: '#94a3b8',
      feeTier: 'Low fees today, standard Bitcoin security',
      userSummary: 'Standard Bitcoin format—secure today. Can optionally be upgraded for long-term preparedness against future quantum computers or a classical break in elliptic-curve cryptography.',
      devSummary: 'Witness v0 P2WPKH (bc1q/tb1q) locked to 20-byte HASH160(secp256k1_pk).'
    }
  };

  const TRIPWIRE_META = {
    'all-ecc': {
      id: 'all-ecc',
      userTitle: 'Full Tripwire (All Elliptic-Curve Locks)',
      userShort: 'Tripwire: Full',
      devTitle: 'Full ECC Tripwire (secp256k1 + P-521)',
      devShort: 'Tripwire: Full ECC',
      userDesc: 'If a flaw is ever proven on Bitcoin (or the network activates the tripwire), elliptic-curve locks turn off so only your Quantum-Proof backup works. Not guaranteed against a secret early attacker before it triggers.',
      devDesc: 'Two-stage opt-in tripwire: disables secp256k1 & P-521 once on-chain canary proof or consensus activation occurs.'
    },
    'secp256k1': {
      id: 'secp256k1',
      userTitle: 'Staged Tripwire (Standard Lock Only)',
      userShort: 'Tripwire: Staged',
      devTitle: 'secp256k1 Canary Tripwire Only',
      devShort: 'Tripwire: secp256k1',
      userDesc: 'Only turns off Current ECC if it’s ever proven compromised, stepping your wallet onto Stronger ECC and your Quantum-Proof backup.',
      devDesc: 'Single-stage opt-in tripwire guarding only the secp256k1 leaf; P-521 and SHRINCS stay enabled.'
    },
    'none': {
      id: 'none',
      userTitle: 'No Tripwire (Manual Control)',
      userShort: 'No Tripwire',
      devTitle: 'No Tripwire (Minimalist Opt-In)',
      devShort: 'No Tripwire',
      userDesc: 'No network tripwire can ever turn off your locks. You keep full manual control and decide for yourself if or when to move coins.',
      devDesc: 'Strict minimalist HashCover: no tripwire opcodes, canary assumptions, or consensus shutoff rules.'
    }
  };

  const THREAT_META = {
    'healthy': {
      id: 'healthy',
      userLabel: 'Normal (Today)',
      userBannerTitle: 'Bitcoin security is normal',
      devLabel: 'ECC Healthy',
      userDesc: 'Today’s reality: there is no evidence of a quantum or classical break in Bitcoin’s elliptic-curve cryptography. Both Standard Bitcoin and Quantum-Ready vaults work normally.',
      devDesc: 'No cryptographic breaks detected. secp256k1, P-521, and SHRINCS all operate normally.'
    },
    'secret-attack': {
      id: 'secret-attack',
      userLabel: 'Secret Attack (Tripwire Untripped)',
      userBannerTitle: 'HYPOTHETICAL SIMULATION: Secret Early Attack — Tripwire Has NOT Triggered Yet',
      devLabel: 'Silent secp256k1 Compromise (Tripwire Untripped)',
      userDesc: 'Hypothetical scenario: a well-funded attacker quietly cracks today’s standard elliptic-curve lock (via a quantum computer or classical math breakthrough), but no defender can afford to prove it on-chain yet and the tripwire hasn’t fired. Notice that a tripwire does NOT protect against this early gap—only vaults without that lock stay safe.',
      devDesc: 'Silent/expensive ECC compromise before any NUMS canary proof or consensus activation: tripwires remain UNTRIPPED, leaving guarded secp256k1 leaves exposed.'
    },
    'secp256k1-broken': {
      id: 'secp256k1-broken',
      userLabel: 'Tripwire Triggered (Standard Off)',
      userBannerTitle: 'HYPOTHETICAL SIMULATION: Standard Lock Compromise Proven — Tripwire Triggered',
      devLabel: 'secp256k1 Tripwire Triggered',
      userDesc: 'Hypothetical scenario: a compromise is proven on Bitcoin (or activated by network consensus). Coins opted into the Tripwire lock off today’s standard lock and remain spendable via Stronger or Quantum-Proof locks.',
      devDesc: 'On-chain canary proof or consensus rule triggered secp256k1 tripwires; OP_CHECKSIG_P521 and OP_CHECKSHRINCS (all leaf 0xc0) stay valid.'
    },
    'all-ecc-broken': {
      id: 'all-ecc-broken',
      userLabel: 'All Tripwires Triggered',
      userBannerTitle: 'HYPOTHETICAL SIMULATION: All Elliptic-Curve Locks Compromised — Full Tripwire Triggered',
      devLabel: 'Full Q-Day (All ECC Tripwires Triggered)',
      userDesc: 'Hypothetical scenario: all elliptic-curve locks are compromised and the full tripwire has fired. Coins opted into the Full Tripwire (and Quantum-Only Vaults) remain spendable via Quantum-Proof locks.',
      devDesc: 'Full ECC tripwires disabled both secp256k1 and P-521 leaves. Only SHA-256 SHRINCS (OP_CHECKSHRINCS) remains valid.'
    }
  };

  function getStatefulSigBytes(slotIndex) {
    if (slotIndex < 0) return STATELESS_SIG_BYTES;
    if (slotIndex < STATEFUL_SIG_CURVE.length) return STATEFUL_SIG_CURVE[slotIndex];
    return STATELESS_SIG_BYTES;
  }

  function formatBtc(sats) {
    return (sats / 1e8).toFixed(8);
  }

  function formatBtcTrim(sats) {
    return parseFloat((sats / 1e8).toFixed(6)).toString();
  }

  function formatSats(sats) {
    return Math.round(sats).toLocaleString('en-US');
  }

  function formatUsd(sats) {
    const val = (sats / 1e8) * BTC_USD_PRICE;
    if (val < 0.01 && val > 0) return '<$0.01';
    return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function shortHex(hex, left = 8, right = 6) {
    if (!hex || hex.length <= left + right + 3) return hex || '';
    return `${hex.slice(0, left)}…${hex.slice(-right)}`;
  }

  function createInitialState() {
    const C = global.HashCoverCrypto;
    const seedPhrase = 'quantum cover merkle hash shrink vault witness root leaf tree backup safe';
    const network = 'signet';

    const shrincsKeys = [
      {
        id: 'key-pure',
        label: 'Cold Quantum-Only Vault',
        keyIndex: 6,
        shrincsPkHex: C.bytesToHex(C.deriveShrincsPubKey(seedPhrase, 6)),
        stateIndex: 0,
        maxCompactSlots: STATEFUL_SIG_CURVE.length,
        stateLost: false,
        usedSlots: []
      },
      {
        id: 'key-tri',
        label: 'Main Protected Savings',
        keyIndex: 0,
        shrincsPkHex: C.bytesToHex(C.deriveShrincsPubKey(seedPhrase, 0)),
        stateIndex: 1,
        maxCompactSlots: STATEFUL_SIG_CURVE.length,
        stateLost: false,
        usedSlots: [
          {
            index: 0,
            txid: C.sha256Hex('tx-init-tri-0'),
            sigBytes: 324,
            timestamp: Date.now() - 1000 * 60 * 60 * 36
          }
        ]
      },
      {
        id: 'key-p521',
        label: 'Extra-Strong Spending Vault',
        keyIndex: 1,
        shrincsPkHex: C.bytesToHex(C.deriveShrincsPubKey(seedPhrase, 1)),
        stateIndex: 0,
        maxCompactSlots: STATEFUL_SIG_CURVE.length,
        stateLost: false,
        usedSlots: []
      },
      {
        id: 'key-hybrid',
        label: 'Manual Hybrid Pocket',
        keyIndex: 2,
        shrincsPkHex: C.bytesToHex(C.deriveShrincsPubKey(seedPhrase, 2)),
        stateIndex: 2,
        maxCompactSlots: STATEFUL_SIG_CURVE.length,
        stateLost: false,
        usedSlots: [
          {
            index: 0,
            txid: C.sha256Hex('tx-init-hyb-0'),
            sigBytes: 324,
            timestamp: Date.now() - 1000 * 60 * 60 * 80
          },
          {
            index: 1,
            txid: C.sha256Hex('tx-init-hyb-1'),
            sigBytes: 548,
            timestamp: Date.now() - 1000 * 60 * 60 * 14
          }
        ]
      }
    ];

    const outPure = C.buildOutputAddress({ network, outputType: 'p2mr-pure', seedPhrase, keyIndex: 6 });
    const outTri = C.buildOutputAddress({ network, outputType: 'p2mr-tri', seedPhrase, keyIndex: 0, tripwire: 'all-ecc' });
    const outP521 = C.buildOutputAddress({ network, outputType: 'p2mr-p521-shrincs', seedPhrase, keyIndex: 1, tripwire: 'all-ecc' });
    const outSecpShrincs = C.buildOutputAddress({ network, outputType: 'p2mr-secp-shrincs', seedPhrase, keyIndex: 2, tripwire: 'none' });
    const outTaproot1 = C.buildOutputAddress({ network, outputType: 'p2tr', seedPhrase, keyIndex: 3 });
    const outSegwit = C.buildOutputAddress({ network, outputType: 'p2wpkh', seedPhrase, keyIndex: 4 });
    const outTaproot2 = C.buildOutputAddress({ network, outputType: 'p2tr', seedPhrase, keyIndex: 5 });

    const utxos = [
      {
        id: 'utxo-taproot-1',
        txid: C.sha256Hex('utxo-legacy-taproot-savings'),
        vout: 0,
        amountSats: 82000000,
        label: 'Long-Term Savings (Standard)',
        outputType: 'p2tr',
        tripwire: 'none',
        keyIndex: 3,
        shrincsKeyId: null,
        confirmations: 412,
        timestamp: Date.now() - 1000 * 60 * 60 * 180,
        outputInfo: outTaproot1
      },
      {
        id: 'utxo-segwit-1',
        txid: C.sha256Hex('utxo-legacy-segwit-checking'),
        vout: 1,
        amountSats: 48000000,
        label: 'Everyday Spending Coin (Standard)',
        outputType: 'p2wpkh',
        tripwire: 'none',
        keyIndex: 4,
        shrincsKeyId: null,
        confirmations: 894,
        timestamp: Date.now() - 1000 * 60 * 60 * 320,
        outputInfo: outSegwit
      },
      {
        id: 'utxo-taproot-2',
        txid: C.sha256Hex('utxo-legacy-taproot-hw'),
        vout: 0,
        amountSats: 28000000,
        label: 'Hardware Backup (Standard)',
        outputType: 'p2tr',
        tripwire: 'none',
        keyIndex: 5,
        shrincsKeyId: null,
        confirmations: 268,
        timestamp: Date.now() - 1000 * 60 * 60 * 96,
        outputInfo: outTaproot2
      },
      {
        id: 'utxo-p2mr-pure',
        txid: C.sha256Hex('utxo-p2mr-pure-cold'),
        vout: 0,
        amountSats: 60000000,
        label: 'Cold Quantum-Only Vault',
        outputType: 'p2mr-pure',
        tripwire: 'none',
        keyIndex: 6,
        shrincsKeyId: 'key-pure',
        confirmations: 120,
        timestamp: Date.now() - 1000 * 60 * 60 * 52,
        outputInfo: outPure
      },
      {
        id: 'utxo-p2mr-tri',
        txid: C.sha256Hex('utxo-p2mr-tri-path'),
        vout: 0,
        amountSats: 75000000,
        label: 'Main Protected Savings',
        outputType: 'p2mr-tri',
        tripwire: 'all-ecc',
        keyIndex: 0,
        shrincsKeyId: 'key-tri',
        confirmations: 64,
        timestamp: Date.now() - 1000 * 60 * 60 * 24,
        outputInfo: outTri
      },
      {
        id: 'utxo-p2mr-p521',
        txid: C.sha256Hex('utxo-p2mr-p521-shrincs'),
        vout: 0,
        amountSats: 42000000,
        label: 'Extra-Strong Spending Vault',
        outputType: 'p2mr-p521-shrincs',
        tripwire: 'all-ecc',
        keyIndex: 1,
        shrincsKeyId: 'key-p521',
        confirmations: 31,
        timestamp: Date.now() - 1000 * 60 * 60 * 11,
        outputInfo: outP521
      },
      {
        id: 'utxo-p2mr-hybrid',
        txid: C.sha256Hex('utxo-p2mr-secp-shrincs'),
        vout: 0,
        amountSats: 25000000,
        label: 'Manual Hybrid Pocket',
        outputType: 'p2mr-secp-shrincs',
        tripwire: 'none',
        keyIndex: 2,
        shrincsKeyId: 'key-hybrid',
        confirmations: 19,
        timestamp: Date.now() - 1000 * 60 * 60 * 6,
        outputInfo: outSecpShrincs
      }
    ];

    const transactions = [
      {
        txid: C.sha256Hex('utxo-p2mr-p521-shrincs'),
        direction: 'sent',
        label: 'Sent Payment (Stronger ECC)',
        amountSats: 12000000,
        feeSats: 1032,
        feeRate: 6,
        vbytes: 172,
        weight: 688,
        baseBytes: 94,
        witnessBytes: 312,
        sigBytes: P521_SIG_BYTES,
        spendPath: 'p521',
        spendPathUserLabel: 'Stronger ECC',
        spendPathLabel: 'P-521 (secp521r1 · 132 B sig)',
        opcodeUsed: 'OP_CHECKSIG_P521',
        leafVersion: '0xc0',
        recipient: C.buildOutputAddress({ network, outputType: 'p2mr-tri', seedPhrase: 'peer-demo', keyIndex: 12, tripwire: 'all-ecc' }).address,
        recipientType: 'p2mr',
        confirmations: 31,
        timestamp: Date.now() - 1000 * 60 * 60 * 11,
        inputs: [{ label: 'Extra-Strong Spending Vault', outputType: 'p2mr-p521-shrincs', amountSats: 54001032 }],
        outputs: [
          { label: 'Recipient (Quantum-Ready)', address: C.buildOutputAddress({ network, outputType: 'p2mr-tri', seedPhrase: 'peer-demo', keyIndex: 12, tripwire: 'all-ecc' }).address, amountSats: 12000000 },
          { label: 'Change returned to wallet', address: outP521.address, amountSats: 42000000 }
        ],
        witnessStack: [
          '<P521_SIG (132 bytes, secp521r1)>',
          'OP_TRIPWIRE_P521_UNTRIPPED OP_VERIFY <66B_P521_PK> OP_CHECKSIG_P521 (72 bytes)',
          '<CONTROL_BLOCK leaf_ver=0xc0 merkle_depth=1 (65 bytes)>'
        ]
      },
      {
        txid: C.sha256Hex('utxo-p2mr-tri-path'),
        direction: 'self',
        label: 'Upgraded Savings to Balanced Protection',
        amountSats: 75000000,
        feeSats: 666,
        feeRate: 6,
        vbytes: 111,
        weight: 444,
        baseBytes: 94,
        witnessBytes: 66,
        sigBytes: 64,
        spendPath: 'secp256k1',
        spendPathUserLabel: 'Current ECC',
        spendPathLabel: 'Taproot Key Path (64 B Schnorr)',
        opcodeUsed: 'Taproot Key Path',
        leafVersion: '—',
        recipient: outTri.address,
        recipientType: 'p2mr',
        confirmations: 64,
        timestamp: Date.now() - 1000 * 60 * 60 * 24,
        inputs: [{ label: 'Older Address (Taproot)', outputType: 'p2tr', amountSats: 75000666 }],
        outputs: [{ label: 'Main Protected Savings', address: outTri.address, amountSats: 75000000 }],
        witnessStack: ['<SCHNORR_SIG (64 bytes)>']
      },
      {
        txid: C.sha256Hex('utxo-p2mr-secp-shrincs'),
        direction: 'sent',
        label: 'Sent Payment (Quantum-Proof Lock)',
        amountSats: 9000000,
        feeSats: 1584,
        feeRate: 6,
        vbytes: 264,
        weight: 1056,
        baseBytes: 94,
        witnessBytes: 678,
        sigBytes: 548,
        spendPath: 'shrincs-stateful',
        spendPathUserLabel: 'Quantum-Proof Lock',
        spendPathLabel: 'SHRINCS Stateful (Slot #1 · 548 B)',
        opcodeUsed: 'OP_CHECKSHRINCS',
        leafVersion: '0xc0',
        recipient: C.buildOutputAddress({ network, outputType: 'p2mr-pure', seedPhrase: 'merchant-pq', keyIndex: 4 }).address,
        recipientType: 'p2mr',
        confirmations: 19,
        timestamp: Date.now() - 1000 * 60 * 60 * 6,
        inputs: [{ label: 'Manual Hybrid Pocket', outputType: 'p2mr-secp-shrincs', amountSats: 34001584 }],
        outputs: [
          { label: 'Recipient (Quantum Vault)', address: C.buildOutputAddress({ network, outputType: 'p2mr-pure', seedPhrase: 'merchant-pq', keyIndex: 4 }).address, amountSats: 9000000 },
          { label: 'Change returned to wallet', address: outSecpShrincs.address, amountSats: 25000000 }
        ],
        witnessStack: [
          '<SHRINCS_STATEFUL_SIG idx=1 (548 bytes, SHA-256 XMSS)>',
          '<48B_SHRINCS_PK> OP_CHECKSHRINCS (50 bytes)',
          '<CONTROL_BLOCK leaf_ver=0xc0 merkle_depth=1 (65 bytes)>'
        ]
      },
      {
        txid: C.sha256Hex('tx-init-stateless-recovery'),
        direction: 'self',
        label: 'Seed Backup Emergency Recovery',
        amountSats: 18000000,
        feeSats: 7810,
        feeRate: 5,
        vbytes: 1562,
        weight: 6248,
        baseBytes: 94,
        witnessBytes: 5872,
        sigBytes: STATELESS_SIG_BYTES,
        spendPath: 'shrincs-stateless',
        spendPathUserLabel: 'Emergency Seed Backup Lock',
        spendPathLabel: 'SHRINCS Stateless Fallback (5,777 B)',
        opcodeUsed: 'OP_CHECKSHRINCS',
        leafVersion: '0xc0',
        recipient: outTri.address,
        recipientType: 'p2mr',
        confirmations: 148,
        timestamp: Date.now() - 1000 * 60 * 60 * 48,
        inputs: [{ label: 'Restored Quantum Vault', outputType: 'p2mr-pure', amountSats: 18007810 }],
        outputs: [{ label: 'Main Protected Savings', address: outTri.address, amountSats: 18000000 }],
        witnessStack: [
          '<SHRINCS_STATELESS_SPHINCS_SIG (5777 bytes, SHA-256)>',
          '<48B_SHRINCS_PK> OP_CHECKSHRINCS (50 bytes)',
          '<CONTROL_BLOCK leaf_ver=0xc0 (33 bytes)>'
        ]
      }
    ];

    return {
      network,
      seedPhrase,
      threatLevel: 'healthy',
      blockHeight: 248912,
      nextKeyIndex: 7,
      shrincsKeys,
      utxos,
      transactions,
      generatedAddresses: [
        {
          id: 'addr-0',
          label: 'Main Protected Savings',
          outputType: 'p2mr-tri',
          tripwire: 'all-ecc',
          keyIndex: 0,
          shrincsKeyId: 'key-tri',
          createdAt: Date.now() - 1000 * 60 * 60 * 24,
          outputInfo: outTri
        }
      ]
    };
  }

  class HashCoverWallet {
    constructor() {
      this.state = this.loadState();
      this.listeners = new Set();
    }

    loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.utxos && parsed.shrincsKeys && parsed.threatLevel) {
            return parsed;
          }
        }
      } catch (err) {
        console.warn('Could not load saved wallet state:', err);
      }
      return createInitialState();
    }

    saveState() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      } catch (err) {
        console.warn('Could not save state:', err);
      }
      this.listeners.forEach((fn) => fn(this.state));
    }

    subscribe(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }

    reset() {
      this.state = createInitialState();
      this.saveState();
    }

    setNetwork(network) {
      if (network !== 'signet' && network !== 'mainnet') return;
      if (this.state.network === network) return;
      const C = global.HashCoverCrypto;
      this.state.network = network;

      this.state.utxos.forEach((u) => {
        u.outputInfo = C.buildOutputAddress({
          network,
          outputType: u.outputType,
          seedPhrase: this.state.seedPhrase,
          keyIndex: u.keyIndex,
          tripwire: u.tripwire || 'none'
        });
      });

      this.state.generatedAddresses.forEach((a) => {
        a.outputInfo = C.buildOutputAddress({
          network,
          outputType: a.outputType,
          seedPhrase: this.state.seedPhrase,
          keyIndex: a.keyIndex,
          tripwire: a.tripwire || 'none'
        });
      });

      this.state.transactions.forEach((tx) => {
        tx.recipient = this._reencodeAddr(tx.recipient, network);
        if (tx.outputs) {
          tx.outputs.forEach((o) => {
            o.address = this._reencodeAddr(o.address, network);
          });
        }
      });

      this.saveState();
    }

    _reencodeAddr(addr, network) {
      const C = global.HashCoverCrypto;
      const decoded = C.decodeSegwitAddress(addr);
      if (!decoded) return addr;
      const hrp = network === 'mainnet' ? 'bc' : 'tb';
      return C.encodeSegwitAddress(hrp, decoded.witnessVersion, decoded.program);
    }

    setThreatLevel(level) {
      if (!THREAT_META[level]) return;
      this.state.threatLevel = level;
      this.saveState();
    }

    getShrincsKey(keyId) {
      return this.state.shrincsKeys.find((k) => k.id === keyId) || null;
    }

    evaluateUtxoStatus(utxo) {
      const threat = this.state.threatLevel;
      const tripwire = utxo.tripwire || 'none';
      const isP2MR = OUTPUT_TYPE_META[utxo.outputType].isP2MR;
      const hasSecp = ['p2mr-tri', 'p2mr-hybrid-ecc', 'p2mr-triple', 'p2mr-secp-shrincs', 'p2tr', 'p2wpkh'].includes(utxo.outputType);
      const hasP521 = ['p2mr-tri', 'p2mr-hybrid-ecc', 'p2mr-triple', 'p2mr-p521-shrincs'].includes(utxo.outputType);
      const hasShrincs = isP2MR;

      const secpBroken = threat === 'secret-attack' || threat === 'secp256k1-broken' || threat === 'all-ecc-broken';
      const p521Broken = threat === 'all-ecc-broken';

      // Crucially: during 'secret-attack', NO tripwire has fired yet!
      const secpBrakeFired = threat === 'secp256k1-broken' || threat === 'all-ecc-broken';
      const p521BrakeFired = threat === 'all-ecc-broken';

      const secpTripped = secpBrakeFired && (tripwire === 'secp256k1' || tripwire === 'all-ecc');
      const p521Tripped = p521BrakeFired && tripwire === 'all-ecc';

      let secpExposed = hasSecp && secpBroken && !secpTripped;
      let p521Exposed = hasP521 && p521Broken && !p521Tripped;
      if (utxo.outputType === 'p2mr-hybrid-ecc') {
        // Hybrid AND path only breaks if BOTH secp256k1 AND P-521 are broken and untripped
        const bothBrokenUntripped = secpBroken && p521Broken && !secpTripped && !p521Tripped;
        secpExposed = bothBrokenUntripped;
        p521Exposed = bothBrokenUntripped;
      } else if (utxo.outputType === 'p2mr-triple') {
        // Triple-Bagged requires SHRINCS too — ECC breaks alone never expose it
        secpExposed = false;
        p521Exposed = false;
      }

      let status = 'safe';
      let badgeLabel = 'Quantum-Ready';
      let devBadgeLabel = 'P2MR Protected';
      let badgeClass = 'badge-emerald';
      let userReason = 'Protected with a Quantum-Proof backup lock.';
      let devReason = 'Witness v2 P2MR output with SHA-256 SHRINCS fallback.';

      if (!isP2MR) {
        if (secpBroken) {
          status = 'exposed';
          badgeLabel = 'At Risk';
          devBadgeLabel = 'EXPOSED (No PQ Path)';
          badgeClass = 'badge-rose';
          userReason = 'Standard Bitcoin address without a quantum backup lock—exposed under this hypothetical scenario.';
          devReason = 'Legacy v0/v1 output relies solely on secp256k1 with no P-521 or SHRINCS leaf.';
        } else {
          status = 'upgrade-needed';
          badgeLabel = 'Standard Bitcoin';
          devBadgeLabel = 'Standard (v0/v1)';
          badgeClass = 'badge-slate';
          userReason = 'Secure today with standard Bitcoin locks. Optional Quantum-Ready upgrade available.';
          devReason = 'Standard v0/v1 output; no P-521 or SHRINCS leaf yet (optional P2MR upgrade available).';
        }
      } else if (secpExposed || p521Exposed) {
        status = 'exposed';
        if (threat === 'secret-attack' && (tripwire === 'secp256k1' || tripwire === 'all-ecc')) {
          badgeLabel = 'At Risk (Tripwire Untripped)';
          devBadgeLabel = 'EXPOSED (Untripped!)';
          userReason = 'The Tripwire has NOT triggered yet because the attack is still secret—showing why a tripwire isn’t a guarantee against a secret early attacker.';
          devReason = 'secp256k1 is compromised silently before any NUMS proof or consensus activation; tripwire has not fired yet.';
        } else {
          badgeLabel = 'At Risk (No Tripwire)';
          devBadgeLabel = 'ECC LEAF EXPOSED';
          userReason = 'Has a Quantum-Proof backup, but no Tripwire—the elliptic-curve lock stays open until you move this coin.';
          devReason = secpExposed
            ? 'secp256k1 leaf lacks opt-in tripwire; sweep via SHRINCS.'
            : 'P-521 leaf lacks Full-ECC tripwire; sweep via SHRINCS.';
        }
        badgeClass = 'badge-rose';
      } else if (secpTripped || p521Tripped) {
        status = 'tripwire-saved';
        badgeLabel = 'Tripwire Active';
        devBadgeLabel = 'TRIPWIRE ACTIVE';
        badgeClass = 'badge-cyan';
        userReason = p521Tripped
          ? 'The Tripwire locked off all elliptic-curve paths. Your coin remains spendable via your Quantum-Proof backup.'
          : 'The Tripwire locked off today’s standard elliptic-curve path. Spend safely via your Stronger or Quantum-Proof lock.';
        devReason = p521Tripped
          ? 'Full ECC tripwire disabled secp256k1 & P-521 leaves. Only OP_CHECKSHRINCS remains valid.'
          : 'secp256k1 tripwire fired! Vulnerable 256-bit leaf disabled; P-521 & SHRINCS remain valid.';
      } else if (utxo.outputType === 'p2mr-triple') {
        status = 'safe';
        badgeLabel = 'Triple-Bagged Vault';
        devBadgeLabel = 'Triple Hybrid (All 3 AND)';
        badgeClass = 'badge-violet';
        userReason = 'Requires Current ECC, Stronger ECC, and Quantum-Proof together—immune to any single or dual scheme break.';
        devReason = 'Single-leaf P2MR requiring secp256k1 + P-521 + SHRINCS simultaneously.';
      } else if (utxo.outputType === 'p2mr-pure') {
        status = 'safe';
        badgeLabel = 'Quantum-Only Vault';
        devBadgeLabel = 'Pure PQ (Zero ECC)';
        badgeClass = 'badge-emerald';
        userReason = 'Uses ONLY your Quantum-Proof lock—immune even to a secret early elliptic-curve attack (never relies on a tripwire).';
        devReason = 'Single-leaf P2MR (OP_CHECKSHRINCS only) — zero ECC attack surface.';
      } else if (utxo.outputType === 'p2mr-p521-shrincs' && threat === 'secret-attack') {
        status = 'safe';
        badgeLabel = 'Unaffected (No Standard Lock)';
        devBadgeLabel = 'Safe (No secp256k1)';
        badgeClass = 'badge-emerald';
        userReason = 'This coin doesn’t use today’s standard elliptic-curve lock, so a secret attack on that lock cannot touch it.';
        devReason = 'P-521 + SHRINCS output has no secp256k1 leaf; unaffected by a secp256k1-only compromise.';
      } else if (tripwire === 'all-ecc') {
        status = 'safe';
        badgeLabel = 'Quantum-Ready · Full Tripwire';
        devBadgeLabel = 'P2MR + Full Tripwire';
        badgeClass = 'badge-emerald';
        userReason = 'Low fees today, with a Quantum-Proof backup and Full Tripwire if a flaw is ever proven on Bitcoin.';
        devReason = 'Opt-in Full ECC tripwire (once triggered) + SHRINCS fallback.';
      } else if (tripwire === 'secp256k1') {
        status = 'safe';
        badgeLabel = 'Quantum-Ready · Staged';
        devBadgeLabel = 'P2MR + secp Tripwire';
        badgeClass = 'badge-cyan';
        userReason = 'Staged Tripwire turns off today’s standard lock if a flaw is ever proven on Bitcoin.';
        devReason = 'Opt-in tripwire guards secp256k1 leaf once triggered; P-521 and SHRINCS stay active.';
      } else {
        status = 'safe';
        badgeLabel = 'Quantum-Ready · Manual';
        devBadgeLabel = 'P2MR (No Tripwire)';
        badgeClass = 'badge-violet';
        userReason = 'Quantum-Proof backup is built in, with manual control (no tripwire).';
        devReason = 'Upgraded to P2MR with SHRINCS leaf, without an automated tripwire.';
      }

      return {
        status,
        badgeLabel,
        devBadgeLabel,
        badgeClass,
        userReason,
        devReason,
        reason: userReason,
        isP2MR,
        hasSecp,
        hasP521,
        hasShrincs,
        secpTripped,
        p521Tripped,
        secpExposed,
        p521Exposed
      };
    }

    getBalances() {
      let total = 0;
      let upgradedP2MR = 0;
      let legacyTaproot = 0;
      let legacySegwit = 0;
      let exposedSats = 0;
      let tripwireGuardedSats = 0;
      let legacyCount = 0;
      let p2mrCount = 0;
      let exposedCount = 0;

      for (const u of this.state.utxos) {
        const evalRes = this.evaluateUtxoStatus(u);
        total += u.amountSats;
        if (evalRes.isP2MR) {
          upgradedP2MR += u.amountSats;
          p2mrCount++;
          if (u.outputType === 'p2mr-pure' || (u.tripwire && u.tripwire !== 'none')) {
            tripwireGuardedSats += u.amountSats;
          }
        } else {
          legacyCount++;
          if (u.outputType === 'p2tr') legacyTaproot += u.amountSats;
          else legacySegwit += u.amountSats;
        }
        if (evalRes.status === 'exposed') {
          exposedSats += u.amountSats;
          exposedCount++;
        }
      }

      const upgradedPercent = total > 0 ? Math.round((upgradedP2MR / total) * 100) : 100;
      return {
        total,
        upgradedP2MR,
        legacyTaproot,
        legacySegwit,
        legacyTotal: legacyTaproot + legacySegwit,
        exposedSats,
        tripwireGuardedSats,
        upgradedPercent,
        legacyCount,
        p2mrCount,
        exposedCount,
        utxoCount: this.state.utxos.length
      };
    }

    getAvailableSpendPaths(utxo) {
      const key = utxo.shrincsKeyId ? this.getShrincsKey(utxo.shrincsKeyId) : null;
      const evalRes = this.evaluateUtxoStatus(utxo);
      const depth = utxo.outputInfo && utxo.outputInfo.tree ? utxo.outputInfo.tree.depth : 0;
      const controlBytes = 33 + depth * 32;
      const paths = [];

      const addSecpPath = () => {
        const tripped = evalRes.secpTripped;
        const exposed = evalRes.secpExposed;
        paths.push({
          id: 'secp256k1',
          tier: 'secp256k1',
          userLabel: tripped ? 'Current ECC (Tripwire Off)' : 'Current ECC',
          userDesc: tripped
            ? 'Disabled by your Tripwire. Pick Stronger ECC or Quantum-Proof instead.'
            : (exposed ? 'Broken in this simulation — avoid using this lock!' : 'Lowest network fee — Bitcoin’s current elliptic-curve lock for everyday spending.'),
          devLabel: tripped
            ? 'secp256k1 Leaf — TRIPWIRE DISABLED'
            : (utxo.outputType === 'p2tr' ? 'Taproot Key Path (secp256k1 · 64 B)' : 'secp256k1 Schnorr Leaf (64 B)'),
          shortLabel: 'Current ECC',
          devShortLabel: 'secp256k1 (64 B)',
          disabled: tripped,
          warning: exposed ? 'Broken in simulation — use Quantum-Proof lock to move funds safely.' : null,
          reason: tripped ? 'Tripwire shut this off because Current ECC is simulated as broken.' : null,
          sigBytes: SCHNORR_SIG_BYTES,
          quantumSafe: false,
          opcode: utxo.outputType === 'p2tr' ? 'Taproot Key Path' : 'OP_CHECKSIG',
          leafVersion: utxo.outputType === 'p2tr' ? '—' : '0xc0',
          scriptBytes: utxo.outputType === 'p2tr' ? 0 : (utxo.tripwire && utxo.tripwire !== 'none' ? 38 : 34),
          controlBlockBytes: utxo.outputType === 'p2tr' ? 0 : controlBytes
        });
      };

      const addP521Path = () => {
        const tripped = evalRes.p521Tripped;
        const exposed = evalRes.p521Exposed;
        paths.push({
          id: 'p521',
          tier: 'p521',
          userLabel: tripped ? 'Stronger ECC (Tripwire Off)' : 'Stronger ECC',
          userDesc: tripped
            ? 'Disabled by your Full Tripwire. Use your Quantum-Proof Lock.'
            : (exposed ? 'Broken in Full Emergency simulation — use Quantum-Proof Lock.' : 'Stronger 521-bit elliptic curve — much harder to crack than Current ECC with only a tiny fee bump.'),
          devLabel: tripped
            ? 'P-521 Leaf — FULL ECC TRIPWIRE DISABLED'
            : 'P-521 Curve Leaf (secp521r1 · 132 B)',
          shortLabel: 'Stronger ECC',
          devShortLabel: 'P-521 (132 B)',
          disabled: tripped,
          warning: exposed ? 'Broken in Full Emergency — move funds using Quantum-Proof Lock.' : null,
          reason: tripped ? 'Full Tripwire shut this off because all elliptic-curve locks are simulated as broken.' : null,
          sigBytes: P521_SIG_BYTES,
          quantumSafe: false,
          opcode: 'OP_CHECKSIG_P521',
          leafVersion: '0xc0',
          scriptBytes: utxo.tripwire === 'all-ecc' ? 72 : 68,
          controlBlockBytes: controlBytes
        });
      };

      const addShrincsPaths = () => {
        const statefulAvailable = key && !key.stateLost && key.stateIndex < key.maxCompactSlots;
        const statefulSig = statefulAvailable ? getStatefulSigBytes(key.stateIndex) : STATELESS_SIG_BYTES;
        paths.push({
          id: 'shrincs-stateful',
          tier: 'shrincs-stateful',
          userLabel: statefulAvailable ? 'Quantum-Proof (Stateful)' : 'Quantum-Proof (State Lost)',
          userDesc: statefulAvailable
            ? 'Hash-based lock resistant to quantum computers and ECC breaks. Compact one-time key stored on this device.'
            : 'Device lost its stateful key tracker — use the Stateless backup path instead.',
          devLabel: statefulAvailable
            ? `SHRINCS Stateful Leaf (Slot #${key.stateIndex} · ${statefulSig} B)`
            : 'SHRINCS Stateful (Unavailable — State Lost)',
          shortLabel: 'Quantum-Proof (Stateful)',
          devShortLabel: `SHRINCS Stateful (${statefulSig} B)`,
          disabled: !statefulAvailable,
          reason: !statefulAvailable ? 'Device key state was wiped — safely use Quantum-Proof (Stateless).' : null,
          sigBytes: statefulSig,
          quantumSafe: true,
          opcode: 'OP_CHECKSHRINCS',
          leafVersion: '0xc0',
          scriptBytes: 50,
          controlBlockBytes: controlBytes
        });
        paths.push({
          id: 'shrincs-stateless',
          tier: 'shrincs-stateless',
          userLabel: 'Quantum-Proof (Stateless)',
          userDesc: 'Always works from just your 12-word recovery phrase, even if you lose your phone. Larger signature and fee.',
          devLabel: 'SHRINCS Stateless Fallback (SPHINCS+ · 5,777 B)',
          shortLabel: 'Quantum-Proof (Stateless)',
          devShortLabel: 'SHRINCS Stateless (5,777 B)',
          disabled: false,
          sigBytes: STATELESS_SIG_BYTES,
          quantumSafe: true,
          opcode: 'OP_CHECKSHRINCS',
          leafVersion: '0xc0',
          scriptBytes: 50,
          controlBlockBytes: controlBytes
        });
      };

      const addHybridEccPath = () => {
        const tripped = evalRes.secpTripped || evalRes.p521Tripped;
        const exposed = evalRes.secpExposed && evalRes.p521Exposed;
        paths.push({
          id: 'hybrid-ecc',
          tier: 'p521',
          userLabel: tripped ? 'Hybrid ECC (Tripwire Off)' : 'Hybrid ECC (Current + Stronger)',
          userDesc: tripped
            ? 'Disabled by your Tripwire. Use your Quantum Path instead.'
            : (exposed ? 'Both ECC curves broken in this simulation — use Quantum Path.' : 'Signs Current ECC and Stronger ECC together in 1 transaction.'),
          devLabel: tripped
            ? 'Hybrid ECC Leaf — TRIPWIRE DISABLED'
            : 'Hybrid ECC Leaf (secp256k1 + P-521 · 196 B)',
          shortLabel: 'Hybrid ECC',
          devShortLabel: 'secp256k1 + P-521 (196 B)',
          disabled: tripped,
          warning: exposed ? 'Both ECC curves broken — spend via Quantum Path.' : null,
          reason: tripped ? 'Tripwire disabled the Hybrid ECC path.' : null,
          sigBytes: SCHNORR_SIG_BYTES + P521_SIG_BYTES,
          quantumSafe: false,
          opcode: 'OP_CHECKSIGVERIFY + OP_CHECKSIG_P521',
          leafVersion: '0xc0',
          scriptBytes: utxo.tripwire && utxo.tripwire !== 'none' ? 110 : 102,
          controlBlockBytes: controlBytes
        });
      };

      const addTriplePaths = () => {
        const statefulAvailable = key && !key.stateLost && key.stateIndex < key.maxCompactSlots;
        const statefulSig = statefulAvailable ? getStatefulSigBytes(key.stateIndex) : STATELESS_SIG_BYTES;
        paths.push({
          id: 'triple-stateful',
          tier: 'shrincs-stateful',
          userLabel: statefulAvailable ? 'Triple-Bagged (Stateful)' : 'Triple-Bagged (State Lost)',
          userDesc: statefulAvailable
            ? 'Signs Current ECC, Stronger ECC, and Quantum-Proof (Stateful) together.'
            : 'Device lost its stateful key tracker — use Triple-Bagged (Stateless) below.',
          devLabel: statefulAvailable
            ? `Triple Hybrid Stateful (secp + P-521 + SHRINCS #${key.stateIndex} · ${SCHNORR_SIG_BYTES + P521_SIG_BYTES + statefulSig} B)`
            : 'Triple Hybrid Stateful (Unavailable — State Lost)',
          shortLabel: 'Triple-Bagged (Stateful)',
          devShortLabel: `Triple Stateful (${SCHNORR_SIG_BYTES + P521_SIG_BYTES + statefulSig} B)`,
          disabled: !statefulAvailable,
          reason: !statefulAvailable ? 'Device state lost — use Triple-Bagged (Stateless).' : null,
          sigBytes: SCHNORR_SIG_BYTES + P521_SIG_BYTES + statefulSig,
          quantumSafe: true,
          opcode: 'OP_CHECKSIGVERIFY + OP_CHECKSIG_P521 + OP_CHECKSHRINCS',
          leafVersion: '0xc0',
          scriptBytes: 152,
          controlBlockBytes: controlBytes
        });
        paths.push({
          id: 'triple-stateless',
          tier: 'shrincs-stateless',
          userLabel: 'Triple-Bagged (Stateless)',
          userDesc: 'Signs Current ECC, Stronger ECC, and Quantum-Proof (Stateless seed fallback) together.',
          devLabel: `Triple Hybrid Stateless (secp + P-521 + SPHINCS+ · ${SCHNORR_SIG_BYTES + P521_SIG_BYTES + STATELESS_SIG_BYTES} B)`,
          shortLabel: 'Triple-Bagged (Stateless)',
          devShortLabel: `Triple Stateless (${(SCHNORR_SIG_BYTES + P521_SIG_BYTES + STATELESS_SIG_BYTES).toLocaleString()} B)`,
          disabled: false,
          sigBytes: SCHNORR_SIG_BYTES + P521_SIG_BYTES + STATELESS_SIG_BYTES,
          quantumSafe: true,
          opcode: 'OP_CHECKSIGVERIFY + OP_CHECKSIG_P521 + OP_CHECKSHRINCS',
          leafVersion: '0xc0',
          scriptBytes: 152,
          controlBlockBytes: controlBytes
        });
      };

      if (utxo.outputType === 'p2mr-hybrid-ecc') {
        addHybridEccPath();
        addShrincsPaths();
      } else if (utxo.outputType === 'p2mr-triple') {
        addTriplePaths();
      } else if (utxo.outputType === 'p2mr-tri') {
        addSecpPath();
        addP521Path();
        addShrincsPaths();
      } else if (utxo.outputType === 'p2mr-p521-shrincs') {
        addP521Path();
        addShrincsPaths();
      } else if (utxo.outputType === 'p2mr-secp-shrincs') {
        addSecpPath();
        addShrincsPaths();
      } else if (utxo.outputType === 'p2mr-triple') {
        status = 'safe';
        badgeLabel = 'Triple-Bagged Vault';
        devBadgeLabel = 'Triple Hybrid (All 3 AND)';
        badgeClass = 'badge-violet';
        userReason = 'Requires Current ECC, Stronger ECC, and Quantum-Proof together—immune to any single or dual scheme break.';
        devReason = 'Single-leaf P2MR requiring secp256k1 + P-521 + SHRINCS simultaneously.';
      } else if (utxo.outputType === 'p2mr-pure') {
        addShrincsPaths();
      } else if (utxo.outputType === 'p2tr') {
        addSecpPath();
      } else {
        paths.push({
          id: 'p2wpkh',
          tier: 'secp256k1',
          userLabel: 'Current ECC (Standard)',
          userDesc: evalRes.secpExposed
            ? 'Broken in this simulation — this Standard Bitcoin coin has no quantum backup.'
            : 'Standard Bitcoin signature. Upgrade these coins to add Stronger ECC & Quantum-Proof paths.',
          devLabel: 'Native SegWit ECDSA (72 B + 33 B pubkey)',
          shortLabel: 'Current ECC',
          devShortLabel: 'ECDSA (72 B)',
          disabled: false,
          warning: evalRes.secpExposed ? 'Broken in simulation — no quantum fallback exists on this address.' : null,
          sigBytes: ECDSA_SIG_BYTES,
          quantumSafe: false,
          opcode: 'OP_CHECKSIG (v0)',
          leafVersion: '—',
          scriptBytes: 33,
          controlBlockBytes: 0
        });
      }

      return paths;
    }

    estimateTransaction({ utxoIds, spendPathChoice = 'auto', spendPathByUtxo = null, recipientAddr, amountSats, feeRate, changeType = 'p2mr-tri', changeTripwire = 'all-ecc' }) {
      const C = global.HashCoverCrypto;
      const selected = this.state.utxos.filter((u) => utxoIds.includes(u.id));
      if (!selected.length) return null;

      const totalIn = selected.reduce((sum, u) => sum + u.amountSats, 0);
      const addrInfo = C.classifyAddress(recipientAddr || '');
      const recipientOutBytes = addrInfo.valid && addrInfo.witnessVersion === 0 && addrInfo.type === 'p2wpkh' ? 31 : 43;

      let witnessBytes = 2;
      let totalSigBytes = 0;
      let totalScriptBytes = 0;
      let totalControlBytes = 0;
      const resolvedPaths = [];

      for (const u of selected) {
        const avail = this.getAvailableSpendPaths(u);
        const requested = (spendPathByUtxo && spendPathByUtxo[u.id]) || spendPathChoice;
        let chosen = null;
        if (requested && requested !== 'auto') {
          chosen = avail.find((p) => p.id === requested && !p.disabled);
        }
        if (!chosen) {
          chosen = avail.find((p) => !p.disabled && !p.warning) || avail.find((p) => !p.disabled) || avail[0];
        }

        const itemCountOverhead = 4;
        const wBytes = chosen.sigBytes + chosen.scriptBytes + chosen.controlBlockBytes + itemCountOverhead;
        const inputVbytes = Math.ceil((41 * 4 + wBytes) / 4);
        const inputFeeSats = Math.ceil(inputVbytes * feeRate);

        resolvedPaths.push({
          utxo: u,
          path: chosen,
          available: avail,
          inputWitnessBytes: wBytes,
          inputVbytes,
          inputFeeSats
        });

        witnessBytes += wBytes;
        totalSigBytes += chosen.sigBytes;
        totalScriptBytes += chosen.scriptBytes;
        totalControlBytes += chosen.controlBlockBytes;
      }

      const baseNoChange = 10 + selected.length * 41 + recipientOutBytes;
      const weightNoChange = baseNoChange * 4 + witnessBytes;
      const vbytesNoChange = Math.ceil(weightNoChange / 4);
      const feeNoChange = Math.ceil(vbytesNoChange * feeRate);

      const changeOutBytes = changeType === 'p2wpkh' ? 31 : 43;
      const baseWithChange = baseNoChange + changeOutBytes;
      const weightWithChange = baseWithChange * 4 + witnessBytes;
      const vbytesWithChange = Math.ceil(weightWithChange / 4);
      const feeWithChange = Math.ceil(vbytesWithChange * feeRate);

      const hasChange = totalIn - amountSats - feeWithChange > 546;
      const baseBytes = hasChange ? baseWithChange : baseNoChange;
      const weight = hasChange ? weightWithChange : weightNoChange;
      const vbytes = hasChange ? vbytesWithChange : vbytesNoChange;
      const feeSats = hasChange ? feeWithChange : Math.max(feeNoChange, totalIn - amountSats);
      const changeSats = hasChange ? totalIn - amountSats - feeSats : 0;
      const overheadVbytes = 10 + recipientOutBytes + (hasChange ? changeOutBytes : 0) + 1;
      const overheadFeeSats = Math.ceil(overheadVbytes * feeRate);

      const calcTier = (sigB, scriptB, ctrlB) => {
        const w = baseBytes * 4 + (2 + selected.length * (sigB + scriptB + ctrlB + 4));
        const vb = Math.ceil(w / 4);
        return { vbytes: vb, feeSats: Math.ceil(vb * feeRate), sigBytes: sigB };
      };

      const anyDisabled = resolvedPaths.some((r) => r.path.disabled);

      return {
        selected,
        resolvedPaths,
        totalIn,
        amountSats,
        feeSats,
        feeRate,
        changeSats,
        hasChange,
        baseBytes,
        witnessBytes,
        overheadVbytes,
        overheadFeeSats,
        totalSigBytes,
        totalScriptBytes,
        totalControlBytes,
        weight,
        vbytes,
        sufficient: !anyDisabled && amountSats > 546 && totalIn >= amountSats + feeNoChange,
        anyDisabled,
        comparisons: {
          secp256k1: calcTier(SCHNORR_SIG_BYTES, 38, 65),
          p521: calcTier(P521_SIG_BYTES, 72, 65),
          shrincsStateful: calcTier(324, 50, 65),
          shrincsStateless: calcTier(STATELESS_SIG_BYTES, 50, 65)
        }
      };
    }

    createReceiveAddress(outputType, label, tripwire = 'all-ecc') {
      const C = global.HashCoverCrypto;
      const keyIndex = this.state.nextKeyIndex++;
      const normalizedTripwire = outputType === 'p2mr-pure' || outputType === 'p2mr-triple' || !OUTPUT_TYPE_META[outputType].isP2MR
        ? 'none'
        : tripwire;

      const outputInfo = C.buildOutputAddress({
        network: this.state.network,
        outputType,
        seedPhrase: this.state.seedPhrase,
        keyIndex,
        tripwire: normalizedTripwire
      });

      let shrincsKeyId = null;
      if (OUTPUT_TYPE_META[outputType].isP2MR) {
        shrincsKeyId = `key-${keyIndex}`;
        this.state.shrincsKeys.unshift({
          id: shrincsKeyId,
          label: `${label || OUTPUT_TYPE_META[outputType].userName} (#${keyIndex})`,
          keyIndex,
          shrincsPkHex: outputInfo.shrincsPkHex,
          stateIndex: 0,
          maxCompactSlots: STATEFUL_SIG_CURVE.length,
          stateLost: false,
          usedSlots: []
        });
      }

      const record = {
        id: `addr-${keyIndex}`,
        label: label || `${OUTPUT_TYPE_META[outputType].userName} #${keyIndex}`,
        outputType,
        tripwire: normalizedTripwire,
        keyIndex,
        shrincsKeyId,
        createdAt: Date.now(),
        outputInfo
      };
      this.state.generatedAddresses.unshift(record);
      this.saveState();
      return record;
    }

    receiveFaucetFunds(addressRecord, amountSats = 25000000) {
      const C = global.HashCoverCrypto;
      this.state.blockHeight++;
      const txid = C.sha256Hex(`faucet|${addressRecord.outputInfo.address}|${Date.now()}|${Math.random()}`);
      const utxo = {
        id: `utxo-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        txid,
        vout: 0,
        amountSats,
        label: addressRecord.label,
        outputType: addressRecord.outputType,
        tripwire: addressRecord.tripwire || 'none',
        keyIndex: addressRecord.keyIndex,
        shrincsKeyId: addressRecord.shrincsKeyId,
        confirmations: 1,
        timestamp: Date.now(),
        outputInfo: addressRecord.outputInfo
      };

      const tx = {
        txid,
        direction: 'received',
        label: `Received into ${OUTPUT_TYPE_META[addressRecord.outputType].userName}`,
        amountSats,
        feeSats: 610,
        feeRate: 5,
        vbytes: 122,
        weight: 488,
        baseBytes: 105,
        witnessBytes: 68,
        sigBytes: 64,
        spendPath: 'secp256k1',
        spendPathUserLabel: 'Test Deposit',
        spendPathLabel: 'SHRINCSnet Faucet Spend',
        opcodeUsed: 'Taproot Key Path',
        leafVersion: '—',
        recipient: addressRecord.outputInfo.address,
        recipientType: addressRecord.outputInfo.witnessVersion === 2 ? 'p2mr' : 'segwit',
        confirmations: 1,
        timestamp: Date.now(),
        inputs: [{ label: 'Test Bitcoin Faucet', outputType: 'p2tr', amountSats: amountSats + 610 }],
        outputs: [{ label: addressRecord.label, address: addressRecord.outputInfo.address, amountSats }],
        witnessStack: ['<FAUCET_SCHNORR_SIG (64 bytes)>']
      };

      this.state.utxos.unshift(utxo);
      this.state.transactions.unshift(tx);
      this.saveState();
      return { utxo, tx };
    }

    broadcastTransaction({
      utxoIds,
      spendPathChoice = 'auto',
      spendPathByUtxo = null,
      recipientAddr,
      amountSats,
      feeRate,
      label,
      changeType = 'p2mr-tri',
      changeTripwire = 'all-ecc',
      isSelfSweep = false,
      targetOutputInfo = null,
      targetKeyIndex = null,
      targetShrincsKeyId = null,
      targetTripwire = 'none'
    }) {
      const C = global.HashCoverCrypto;
      const est = this.estimateTransaction({
        utxoIds,
        spendPathChoice,
        spendPathByUtxo,
        recipientAddr,
        amountSats,
        feeRate,
        changeType,
        changeTripwire
      });

      if (!est || !est.sufficient) {
        throw new Error('Insufficient funds or selected lock is disabled.');
      }

      this.state.blockHeight++;
      const txid = C.sha256Hex(`tx|${utxoIds.join(',')}|${recipientAddr}|${amountSats}|${Date.now()}`);
      const primaryPath = est.resolvedPaths[0].path;
      const witnessStack = [];

      for (const { utxo, path } of est.resolvedPaths) {
        const key = utxo.shrincsKeyId ? this.getShrincsKey(utxo.shrincsKeyId) : null;
        if (key && (path.id === 'shrincs-stateful' || path.id === 'triple-stateful')) {
          const usedIdx = key.stateIndex;
          key.usedSlots.push({
            index: usedIdx,
            txid,
            sigBytes: path.sigBytes,
            timestamp: Date.now()
          });
          key.stateIndex = usedIdx + 1;
        }

        if (path.id === 'triple-stateful' || path.id === 'triple-stateless') {
          witnessStack.push(`<SCHNORR_SIG (64 B)> <P521_SIG (132 B)> <SHRINCS_${path.id === 'triple-stateful' ? 'STATEFUL' : 'STATELESS'}_SIG>`);
          witnessStack.push(`<32B_SECP> OP_CHECKSIGVERIFY <66B_P521> OP_CHECKSIG_P521 OP_VERIFY <48B_SHRINCS> OP_CHECKSHRINCS (${path.scriptBytes} bytes)`);
          witnessStack.push(`<CONTROL_BLOCK leaf_ver=0xc0 (${path.controlBlockBytes} bytes)>`);
        } else if (path.id === 'hybrid-ecc') {
          witnessStack.push(`<SCHNORR_SIG (64 bytes)> <P521_SIG (132 bytes)>`);
          witnessStack.push(`<32B_SECP_PK> OP_CHECKSIGVERIFY <66B_P521_PK> OP_CHECKSIG_P521 (${path.scriptBytes} bytes)`);
          witnessStack.push(`<CONTROL_BLOCK leaf_ver=0xc0 (${path.controlBlockBytes} bytes)>`);
        } else if (path.id === 'shrincs-stateful') {
          witnessStack.push(`<SHRINCS_STATEFUL_SIG (${path.sigBytes} bytes, SHA-256 XMSS)>`);
          witnessStack.push(`<48B_SHRINCS_PK> OP_CHECKSHRINCS (${path.scriptBytes} bytes)`);
          witnessStack.push(`<CONTROL_BLOCK leaf_ver=0xc0 (${path.controlBlockBytes} bytes)>`);
        } else if (path.id === 'shrincs-stateless') {
          witnessStack.push(`<SHRINCS_STATELESS_SIG (5777 bytes, SHA-256 SPHINCS+)>`);
          witnessStack.push(`<48B_SHRINCS_PK> OP_CHECKSHRINCS (${path.scriptBytes} bytes)`);
          witnessStack.push(`<CONTROL_BLOCK leaf_ver=0xc0 (${path.controlBlockBytes} bytes)>`);
        } else if (path.id === 'p521') {
          witnessStack.push(`<P521_SIG (132 bytes, secp521r1)>`);
          witnessStack.push(`${utxo.tripwire === 'all-ecc' ? 'OP_TRIPWIRE_P521_UNTRIPPED OP_VERIFY ' : ''}<66B_P521_PK> OP_CHECKSIG_P521 (${path.scriptBytes} bytes)`);
          witnessStack.push(`<CONTROL_BLOCK leaf_ver=0xc0 (${path.controlBlockBytes} bytes)>`);
        } else if (path.id === 'secp256k1') {
          witnessStack.push(`<SCHNORR_SIG (64 bytes, secp256k1)>`);
          if (path.scriptBytes > 0) {
            witnessStack.push(`${utxo.tripwire && utxo.tripwire !== 'none' ? 'OP_TRIPWIRE_SECP256K1_UNTRIPPED OP_VERIFY ' : ''}<32B_SECP_PK> OP_CHECKSIG (${path.scriptBytes} bytes)`);
            witnessStack.push(`<CONTROL_BLOCK leaf_ver=0xc0 (${path.controlBlockBytes} bytes)>`);
          }
        } else {
          witnessStack.push(`<ECDSA_SIG (72 bytes, secp256k1)>`);
          witnessStack.push(`<COMPRESSED_PUBKEY (33 bytes)>`);
        }
      }

      const spentSet = new Set(utxoIds);
      this.state.utxos = this.state.utxos.filter((u) => !spentSet.has(u.id));

      const outputs = [
        {
          label: isSelfSweep ? (label || 'Protected Vault') : 'Recipient',
          address: recipientAddr,
          amountSats
        }
      ];

      if (isSelfSweep && targetOutputInfo) {
        this.state.utxos.unshift({
          id: `utxo-${Date.now()}-sweep`,
          txid,
          vout: 0,
          amountSats,
          label: label || OUTPUT_TYPE_META[targetOutputInfo.outputType].userName,
          outputType: targetOutputInfo.outputType,
          tripwire: targetTripwire,
          keyIndex: targetKeyIndex,
          shrincsKeyId: targetShrincsKeyId,
          confirmations: 1,
          timestamp: Date.now(),
          outputInfo: targetOutputInfo
        });
      }

      if (est.hasChange && est.changeSats > 546) {
        const changeKeyIndex = this.state.nextKeyIndex++;
        const normChangeTrip = changeType === 'p2mr-pure' || !OUTPUT_TYPE_META[changeType].isP2MR ? 'none' : changeTripwire;
        const changeOutputInfo = C.buildOutputAddress({
          network: this.state.network,
          outputType: changeType,
          seedPhrase: this.state.seedPhrase,
          keyIndex: changeKeyIndex,
          tripwire: normChangeTrip
        });

        let changeShrincsKeyId = null;
        if (OUTPUT_TYPE_META[changeType].isP2MR) {
          changeShrincsKeyId = `key-${changeKeyIndex}`;
          this.state.shrincsKeys.unshift({
            id: changeShrincsKeyId,
            label: `Protected Change (#${changeKeyIndex})`,
            keyIndex: changeKeyIndex,
            shrincsPkHex: changeOutputInfo.shrincsPkHex,
            stateIndex: 0,
            maxCompactSlots: STATEFUL_SIG_CURVE.length,
            stateLost: false,
            usedSlots: []
          });
        }

        this.state.utxos.unshift({
          id: `utxo-${Date.now()}-chg`,
          txid,
          vout: 1,
          amountSats: est.changeSats,
          label: `Change (${OUTPUT_TYPE_META[changeType].userName})`,
          outputType: changeType,
          tripwire: normChangeTrip,
          keyIndex: changeKeyIndex,
          shrincsKeyId: changeShrincsKeyId,
          confirmations: 1,
          timestamp: Date.now(),
          outputInfo: changeOutputInfo
        });

        outputs.push({
          label: `Change returned (${OUTPUT_TYPE_META[changeType].userName})`,
          address: changeOutputInfo.address,
          amountSats: est.changeSats
        });
      }

      const addrClass = C.classifyAddress(recipientAddr);
      const uniqueShortLabels = Array.from(new Set(est.resolvedPaths.map((r) => r.path.shortLabel)));
      const uniqueDevLabels = Array.from(new Set(est.resolvedPaths.map((r) => r.path.devShortLabel)));
      const combinedUserLabel = uniqueShortLabels.length > 1
        ? `Mixed (${uniqueShortLabels.join(' + ')})`
        : primaryPath.shortLabel;
      const combinedDevLabel = uniqueDevLabels.length > 1
        ? `Mixed (${uniqueDevLabels.join(' + ')})`
        : primaryPath.devLabel;

      const tx = {
        txid,
        direction: isSelfSweep ? 'self' : 'sent',
        label: label || `Sent Payment (${combinedUserLabel})`,
        amountSats,
        feeSats: est.feeSats,
        feeRate: est.feeRate,
        vbytes: est.vbytes,
        weight: est.weight,
        baseBytes: est.baseBytes,
        witnessBytes: est.witnessBytes,
        sigBytes: est.totalSigBytes,
        spendPath: uniqueShortLabels.length > 1 ? 'mixed' : primaryPath.id,
        spendPathUserLabel: combinedUserLabel,
        spendPathLabel: combinedDevLabel,
        opcodeUsed: Array.from(new Set(est.resolvedPaths.map((r) => r.path.opcode))).join(' + '),
        leafVersion: primaryPath.leafVersion,
        recipient: recipientAddr,
        recipientType: addrClass.type || 'unknown',
        confirmations: 1,
        timestamp: Date.now(),
        inputs: est.resolvedPaths.map(({ utxo, path }) => ({
          label: utxo.label,
          outputType: utxo.outputType,
          amountSats: utxo.amountSats,
          spendPath: path.shortLabel
        })),
        outputs,
        witnessStack
      };

      this.state.transactions.unshift(tx);
      this.saveState();
      return tx;
    }

    upgradeUtxosToP2MR({ utxoIds, targetOutputType = 'p2mr-tri', tripwire = 'all-ecc', feeRate = 6, label }) {
      const selected = this.state.utxos.filter((u) => utxoIds.includes(u.id));
      if (!selected.length) throw new Error('Select at least one coin to protect.');

      const normalizedTripwire = targetOutputType === 'p2mr-pure' ? 'none' : tripwire;
      const targetName = label || `Protected ${OUTPUT_TYPE_META[targetOutputType].userName}`;
      const freshAddr = this.createReceiveAddress(targetOutputType, targetName, normalizedTripwire);
      const totalIn = selected.reduce((sum, u) => sum + u.amountSats, 0);

      const preferredPath = this.state.threatLevel === 'healthy' ? 'secp256k1' : 'shrincs-stateful';
      const probe = this.estimateTransaction({
        utxoIds,
        spendPathChoice: preferredPath,
        recipientAddr: freshAddr.outputInfo.address,
        amountSats: Math.max(1000, totalIn - 1000),
        feeRate
      });

      const sweepAmount = totalIn - probe.feeSats;
      if (sweepAmount <= 546) {
        throw new Error('Selected coin amount is too small to cover the network upgrade fee.');
      }

      return this.broadcastTransaction({
        utxoIds,
        spendPathChoice: preferredPath,
        recipientAddr: freshAddr.outputInfo.address,
        amountSats: sweepAmount,
        feeRate,
        label: `Protected ${selected.length} coin${selected.length > 1 ? 's' : ''} → ${OUTPUT_TYPE_META[targetOutputType].userName}`,
        isSelfSweep: true,
        targetOutputInfo: freshAddr.outputInfo,
        targetKeyIndex: freshAddr.keyIndex,
        targetShrincsKeyId: freshAddr.shrincsKeyId,
        targetTripwire: normalizedTripwire
      });
    }

    simulateSeedOnlyRestore(keyId = null) {
      const targets = keyId
        ? this.state.shrincsKeys.filter((k) => k.id === keyId)
        : this.state.shrincsKeys;
      targets.forEach((k) => {
        k.stateLost = true;
      });
      this.saveState();
      return targets.length;
    }

    sweepStatelessKeyToFreshP2MR(keyId, feeRate = 5) {
      const key = this.getShrincsKey(keyId);
      if (!key) throw new Error('Backup key not found.');
      const matchingUtxos = this.state.utxos.filter((u) => u.shrincsKeyId === keyId);
      if (!matchingUtxos.length) throw new Error('This vault has no remaining coins to move.');

      const origType = matchingUtxos[0].outputType;
      const origTrip = matchingUtxos[0].tripwire || 'all-ecc';
      const freshAddr = this.createReceiveAddress(origType, `Fresh ${OUTPUT_TYPE_META[origType].userName}`, origTrip);
      const utxoIds = matchingUtxos.map((u) => u.id);
      const totalIn = matchingUtxos.reduce((s, u) => s + u.amountSats, 0);

      const probe = this.estimateTransaction({
        utxoIds,
        spendPathChoice: 'shrincs-stateless',
        recipientAddr: freshAddr.outputInfo.address,
        amountSats: Math.max(1000, totalIn - 2000),
        feeRate
      });
      const sweepAmount = totalIn - probe.feeSats;
      if (sweepAmount <= 546) throw new Error('Balance too small to cover emergency recovery fee.');

      return this.broadcastTransaction({
        utxoIds,
        spendPathChoice: 'shrincs-stateless',
        recipientAddr: freshAddr.outputInfo.address,
        amountSats: sweepAmount,
        feeRate,
        label: `Recovered Vault → Fresh Low-Fee Protection`,
        isSelfSweep: true,
        targetOutputInfo: freshAddr.outputInfo,
        targetKeyIndex: freshAddr.keyIndex,
        targetShrincsKeyId: freshAddr.shrincsKeyId,
        targetTripwire: origTrip
      });
    }

    exportDescriptorBackup() {
      return JSON.stringify(
        {
          format: 'hashcover-wallet-backup-v2',
          network: this.state.network,
          specs: ['BIP-360 (P2MR)', 'BIP-363 (SHRINCS)', 'P-521 (secp521r1)', 'Opt-In Tripwire'],
          note: 'Keep this Vault Blueprint file alongside your 12-word recovery phrase so any wallet can restore your multi-lock setup.',
          outputs: this.state.utxos.map((u) => ({
            label: u.label,
            address: u.outputInfo.address,
            outputType: u.outputType,
            witnessVersion: u.outputInfo.witnessVersion,
            tripwire: u.tripwire || 'none',
            merkleRoot: u.outputInfo.merkleRoot,
            descriptor: u.outputInfo.descriptor
          }))
        },
        null,
        2
      );
    }
  }

  global.HashCoverWallet = HashCoverWallet;
  global.HashCoverMeta = {
    OUTPUT_TYPE_META,
    TRIPWIRE_META,
    THREAT_META,
    STATEFUL_SIG_CURVE,
    STATELESS_SIG_BYTES,
    P521_SIG_BYTES,
    SCHNORR_SIG_BYTES,
    ECDSA_SIG_BYTES,
    BTC_USD_PRICE,
    getStatefulSigBytes,
    formatBtc,
    formatBtcTrim,
    formatSats,
    formatUsd,
    shortHex
  };
})(window);

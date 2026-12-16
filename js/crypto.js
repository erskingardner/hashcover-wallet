// HashCover Cryptographic Utilities
// Pure-JS SHA-256, BIP-340/341/360 Tagged Hashes, Bech32/Bech32m (v0/v1/v2),
// P2MR Merkle Root Builder with secp256k1, P-521 (secp521r1), SHRINCS, and Opt-In Tripwire policies

(function (global) {
  'use strict';

  const BECH32_CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
  const BECH32_CONST = 1;
  const BECH32M_CONST = 0x2bc830a3;
  const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];

  function utf8ToBytes(str) {
    return new TextEncoder().encode(str);
  }

  function hexToBytes(hex) {
    const clean = hex.replace(/^0x/, '').replace(/\s+/g, '');
    const out = new Uint8Array(clean.length / 2);
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  function bytesToHex(bytes) {
    let hex = '';
    for (let i = 0; i < bytes.length; i++) {
      hex += bytes[i].toString(16).padStart(2, '0');
    }
    return hex;
  }

  function concatBytes(...arrays) {
    const total = arrays.reduce((sum, a) => sum + a.length, 0);
    const out = new Uint8Array(total);
    let offset = 0;
    for (const a of arrays) {
      out.set(a, offset);
      offset += a.length;
    }
    return out;
  }

  // --- Pure-JS SHA-256 (FIPS 180-4) ---
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbef9a3f7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);
  // Ensure K[27] is exact FIPS 180-4 constant 0xbf597fc7
  K[27] = 0xbf597fc7;

  function sha256(input) {
    const data = typeof input === 'string' ? utf8ToBytes(input) : input;
    const bitLen = data.length * 8;
    const padLen = ((data.length + 9 + 63) & ~63);
    const buf = new Uint8Array(padLen);
    buf.set(data);
    buf[data.length] = 0x80;
    const view = new DataView(buf.buffer);
    view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(padLen - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;

    const w = new Uint32Array(64);
    for (let i = 0; i < padLen; i += 64) {
      for (let t = 0; t < 16; t++) w[t] = view.getUint32(i + t * 4, false);
      for (let t = 16; t < 64; t++) {
        const s0 = ((w[t - 15] >>> 7) | (w[t - 15] << 25)) ^ ((w[t - 15] >>> 18) | (w[t - 15] << 14)) ^ (w[t - 15] >>> 3);
        const s1 = ((w[t - 2] >>> 17) | (w[t - 2] << 15)) ^ ((w[t - 2] >>> 19) | (w[t - 2] << 13)) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }

      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let t = 0; t < 64; t++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;

        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }

      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    const out = new Uint8Array(32);
    const outView = new DataView(out.buffer);
    outView.setUint32(0, h0, false); outView.setUint32(4, h1, false);
    outView.setUint32(8, h2, false); outView.setUint32(12, h3, false);
    outView.setUint32(16, h4, false); outView.setUint32(20, h5, false);
    outView.setUint32(24, h6, false); outView.setUint32(28, h7, false);
    return out;
  }

  function sha256Hex(input) {
    return bytesToHex(sha256(input));
  }

  function taggedHash(tag, msgBytes) {
    const tagHash = sha256(utf8ToBytes(tag));
    const msg = typeof msgBytes === 'string' ? utf8ToBytes(msgBytes) : msgBytes;
    return sha256(concatBytes(tagHash, tagHash, msg));
  }

  // --- Bech32 / Bech32m (BIP-173 & BIP-350) ---
  function polymod(values) {
    let chk = 1;
    for (let p = 0; p < values.length; p++) {
      const top = chk >>> 25;
      chk = ((chk & 0x1ffffff) << 5) ^ values[p];
      for (let i = 0; i < 5; i++) {
        if ((top >>> i) & 1) chk ^= GEN[i];
      }
    }
    return chk;
  }

  function hrpExpand(hrp) {
    const ret = [];
    for (let i = 0; i < hrp.length; i++) ret.push(hrp.charCodeAt(i) >>> 5);
    ret.push(0);
    for (let i = 0; i < hrp.length; i++) ret.push(hrp.charCodeAt(i) & 31);
    return ret;
  }

  function createChecksum(hrp, data, specConst) {
    const values = hrpExpand(hrp).concat(data).concat([0, 0, 0, 0, 0, 0]);
    const mod = polymod(values) ^ specConst;
    const ret = [];
    for (let p = 0; p < 6; p++) ret.push((mod >>> (5 * (5 - p))) & 31);
    return ret;
  }

  function verifyChecksum(hrp, data) {
    const check = polymod(hrpExpand(hrp).concat(data));
    if (check === BECH32_CONST) return 'bech32';
    if (check === BECH32M_CONST) return 'bech32m';
    return null;
  }

  function convertBits(data, fromBits, toBits, pad) {
    let acc = 0, bits = 0;
    const ret = [];
    const maxv = (1 << toBits) - 1;
    for (let p = 0; p < data.length; p++) {
      const value = data[p];
      if (value < 0 || (value >>> fromBits) !== 0) return null;
      acc = (acc << fromBits) | value;
      bits += fromBits;
      while (bits >= toBits) {
        bits -= toBits;
        ret.push((acc >>> bits) & maxv);
      }
    }
    if (pad) {
      if (bits > 0) ret.push((acc << (toBits - bits)) & maxv);
    } else if (bits >= fromBits || ((acc << (toBits - bits)) & maxv)) {
      return null;
    }
    return ret;
  }

  function encodeSegwitAddress(hrp, witnessVersion, programBytes) {
    const words = [witnessVersion].concat(convertBits(programBytes, 8, 5, true));
    const specConst = witnessVersion === 0 ? BECH32_CONST : BECH32M_CONST;
    const combined = words.concat(createChecksum(hrp, words, specConst));
    let out = hrp + '1';
    for (let i = 0; i < combined.length; i++) out += BECH32_CHARSET[combined[i]];
    return out;
  }

  function decodeSegwitAddress(addr) {
    if (!addr || typeof addr !== 'string') return null;
    const lower = addr.trim().toLowerCase();
    const pos = lower.lastIndexOf('1');
    if (pos < 1 || pos + 7 > lower.length || lower.length > 90) return null;
    const hrp = lower.slice(0, pos);
    const data = [];
    for (let i = pos + 1; i < lower.length; i++) {
      const idx = BECH32_CHARSET.indexOf(lower[i]);
      if (idx === -1) return null;
      data.push(idx);
    }
    const spec = verifyChecksum(hrp, data);
    if (!spec) return null;
    const witver = data[0];
    if (witver === 0 && spec !== 'bech32') return null;
    if (witver > 0 && spec !== 'bech32m') return null;
    const program = convertBits(data.slice(1, -6), 5, 8, false);
    if (!program || program.length < 2 || program.length > 40) return null;
    if (witver === 0 && program.length !== 20 && program.length !== 32) return null;
    if ((witver === 1 || witver === 2) && program.length !== 32) return null;
    return {
      hrp,
      witnessVersion: witver,
      program: new Uint8Array(program),
      programHex: bytesToHex(new Uint8Array(program)),
      encoding: spec
    };
  }

  // --- Key Derivation for SHRINCS (48B), P-521 (66B compressed), secp256k1 (32B x-only), P2WPKH (20B) ---
  function deriveShrincsPubKey(seedPhrase, keyIndex) {
    const part1 = taggedHash('SHRINCS/pk-seed', `${seedPhrase}|shrincs|${keyIndex}|seed`).slice(0, 16);
    const part2 = taggedHash('SHRINCS/pk-root', `${seedPhrase}|shrincs|${keyIndex}|root`);
    return concatBytes(part1, part2); // 48 bytes
  }

  function deriveP521PubKey(seedPhrase, keyIndex) {
    // 66-byte compressed secp521r1 point: 0x02/0x03 prefix || 65-byte x-coordinate (top byte masked to 0x01)
    const p1 = taggedHash('P521/x-hi', `${seedPhrase}|p521|${keyIndex}|hi`);
    const p2 = taggedHash('P521/x-lo', `${seedPhrase}|p521|${keyIndex}|lo`);
    const prefix = new Uint8Array([0x02 | (p1[0] & 1), p1[1] & 0x01]);
    return concatBytes(prefix, p1, p2); // 66 bytes
  }

  function deriveSecpPubKey(seedPhrase, keyIndex) {
    return taggedHash('BIP340/xonly-pk', `${seedPhrase}|secp256k1|${keyIndex}`); // 32 bytes
  }

  function deriveHash160(seedPhrase, keyIndex) {
    return taggedHash('P2WPKH/hash160', `${seedPhrase}|wpkh|${keyIndex}`).slice(0, 20);
  }

  function computeTapLeafHash(leafVersion, scriptText) {
    const scriptBytes = utf8ToBytes(scriptText);
    const payload = concatBytes(new Uint8Array([leafVersion, scriptBytes.length & 0xff]), scriptBytes);
    return taggedHash('TapLeaf', payload);
  }

  function computeTapBranchHash(leftBytes, rightBytes) {
    const leftHex = bytesToHex(leftBytes);
    const rightHex = bytesToHex(rightBytes);
    const ordered = leftHex <= rightHex
      ? concatBytes(leftBytes, rightBytes)
      : concatBytes(rightBytes, leftBytes);
    return taggedHash('TapBranch', ordered);
  }

  function buildP2MRTree(leaves) {
    const hashedLeaves = leaves.map((leaf) => {
      const hash = computeTapLeafHash(leaf.leafVersion, leaf.fullScriptAsm || leaf.scriptAsm);
      return {
        ...leaf,
        leafHash: bytesToHex(hash),
        leafHashBytes: hash
      };
    });

    if (hashedLeaves.length === 1) {
      return {
        leaves: hashedLeaves,
        merkleRoot: hashedLeaves[0].leafHash,
        merkleRootBytes: hashedLeaves[0].leafHashBytes,
        depth: 0
      };
    }

    let level = hashedLeaves.map((l) => l.leafHashBytes);
    let depth = 0;
    while (level.length > 1) {
      const next = [];
      for (let i = 0; i < level.length; i += 2) {
        if (i + 1 < level.length) {
          next.push(computeTapBranchHash(level[i], level[i + 1]));
        } else {
          next.push(level[i]);
        }
      }
      level = next;
      depth++;
    }

    return {
      leaves: hashedLeaves,
      merkleRoot: bytesToHex(level[0]),
      merkleRootBytes: level[0],
      depth
    };
  }

  function makeTripwireTag(tripwireMode, curveKind) {
    if (tripwireMode === 'none') return '';
    if (tripwireMode === 'secp256k1' && curveKind === 'secp256k1') {
      return 'OP_TRIPWIRE_SECP256K1_UNTRIPPED OP_VERIFY ';
    }
    if (tripwireMode === 'all-ecc' && (curveKind === 'secp256k1' || curveKind === 'p521')) {
      return curveKind === 'secp256k1'
        ? 'OP_TRIPWIRE_SECP256K1_UNTRIPPED OP_VERIFY '
        : 'OP_TRIPWIRE_P521_UNTRIPPED OP_VERIFY ';
    }
    return '';
  }

  function buildOutputAddress({ network, outputType, seedPhrase, keyIndex, tripwire = 'none' }) {
    const hrp = network === 'mainnet' ? 'bc' : 'tb';
    const shrincsPkHex = bytesToHex(deriveShrincsPubKey(seedPhrase, keyIndex));
    const p521PkHex = bytesToHex(deriveP521PubKey(seedPhrase, keyIndex));
    const secpPkHex = bytesToHex(deriveSecpPubKey(seedPhrase, keyIndex));

    const shrincsLeaf = {
      id: 'shrincs',
      label: 'SHRINCS Post-Quantum Leaf',
      kind: 'shrincs',
      leafVersion: 0xc0,
      leafVersionHex: '0xc0',
      sigScheme: 'SHRINCS (SHA-256)',
      tripwireGuarded: false,
      scriptAsm: `<${shrincsPkHex.slice(0, 10)}…${shrincsPkHex.slice(-6)} (48B)> OP_CHECKSHRINCS`,
      fullScriptAsm: `<${shrincsPkHex}> OP_CHECKSHRINCS`,
      quantumSafe: true
    };

    const p521Guard = makeTripwireTag(tripwire, 'p521');
    const p521Leaf = {
      id: 'p521',
      label: 'P-521 Elliptic Curve Leaf',
      kind: 'p521',
      leafVersion: 0xc0,
      leafVersionHex: '0xc0',
      sigScheme: 'ECDSA / Schnorr P-521 (secp521r1)',
      tripwireGuarded: Boolean(p521Guard),
      scriptAsm: `${p521Guard}<${p521PkHex.slice(0, 10)}…${p521PkHex.slice(-6)} (66B)> OP_CHECKSIG_P521`,
      fullScriptAsm: `${p521Guard}<${p521PkHex}> OP_CHECKSIG_P521`,
      quantumSafe: false
    };

    const secpGuard = makeTripwireTag(tripwire, 'secp256k1');
    const secpLeaf = {
      id: 'secp256k1',
      label: 'secp256k1 Fast ECC Leaf',
      kind: 'secp256k1',
      leafVersion: 0xc0,
      leafVersionHex: '0xc0',
      sigScheme: 'Schnorr (secp256k1)',
      tripwireGuarded: Boolean(secpGuard),
      scriptAsm: `${secpGuard}<${secpPkHex.slice(0, 10)}…${secpPkHex.slice(-6)} (32B)> OP_CHECKSIG`,
      fullScriptAsm: `${secpGuard}<${secpPkHex}> OP_CHECKSIG`,
      quantumSafe: false
    };

    if (outputType === 'p2mr-hybrid-ecc') {
      // 2-leaf P2MR: (secp256k1 AND P-521) OR SHRINCS
      const hybridGuard = tripwire !== 'none'
        ? (tripwire === 'all-ecc'
            ? 'OP_TRIPWIRE_SECP256K1_UNTRIPPED OP_VERIFY OP_TRIPWIRE_P521_UNTRIPPED OP_VERIFY '
            : 'OP_TRIPWIRE_SECP256K1_UNTRIPPED OP_VERIFY ')
        : '';
      const hybridEccLeaf = {
        id: 'hybrid-ecc',
        label: 'Hybrid ECC Leaf (secp256k1 + P-521)',
        kind: 'hybrid-ecc',
        leafVersion: 0xc0,
        leafVersionHex: '0xc0',
        sigScheme: 'Hybrid secp256k1 + P-521 (AND)',
        tripwireGuarded: Boolean(hybridGuard),
        scriptAsm: `${hybridGuard}<${secpPkHex.slice(0, 10)}… (32B)> OP_CHECKSIGVERIFY <${p521PkHex.slice(0, 10)}… (66B)> OP_CHECKSIG_P521`,
        fullScriptAsm: `${hybridGuard}<${secpPkHex}> OP_CHECKSIGVERIFY <${p521PkHex}> OP_CHECKSIG_P521`,
        quantumSafe: false
      };
      const leaves = [hybridEccLeaf, shrincsLeaf];
      const tree = buildP2MRTree(leaves);
      const address = encodeSegwitAddress(hrp, 2, tree.merkleRootBytes);
      return {
        outputType,
        witnessVersion: 2,
        hrp,
        address,
        tripwire,
        programHex: tree.merkleRoot,
        merkleRoot: tree.merkleRoot,
        shrincsPkHex,
        p521PkHex,
        secpPkHex,
        hasKeyPath: false,
        tree,
        descriptor: `p2mr(${tripwire !== 'none' ? `tripwire(${tripwire}), ` : ''}{and(pk_secp(${secpPkHex.slice(0, 10)}…), pk_p521(${p521PkHex.slice(0, 10)}…)), shrincs(${shrincsPkHex.slice(0, 10)}…)})`
      };
    }

    if (outputType === 'p2mr-triple') {
      // Single-leaf P2MR: secp256k1 AND P-521 AND SHRINCS (Triple-Bagged)
      const tripleLeaf = {
        id: 'triple',
        label: 'Triple-Bagged Leaf (secp256k1 + P-521 + SHRINCS)',
        kind: 'triple',
        leafVersion: 0xc0,
        leafVersionHex: '0xc0',
        sigScheme: 'Triple Hybrid (secp256k1 + P-521 + SHRINCS)',
        tripwireGuarded: false,
        scriptAsm: `<${secpPkHex.slice(0, 8)}… (32B)> OP_CHECKSIGVERIFY <${p521PkHex.slice(0, 8)}… (66B)> OP_CHECKSIG_P521 OP_VERIFY <${shrincsPkHex.slice(0, 8)}… (48B)> OP_CHECKSHRINCS`,
        fullScriptAsm: `<${secpPkHex}> OP_CHECKSIGVERIFY <${p521PkHex}> OP_CHECKSIG_P521 OP_VERIFY <${shrincsPkHex}> OP_CHECKSHRINCS`,
        quantumSafe: true
      };
      const leaves = [tripleLeaf];
      const tree = buildP2MRTree(leaves);
      const address = encodeSegwitAddress(hrp, 2, tree.merkleRootBytes);
      return {
        outputType,
        witnessVersion: 2,
        hrp,
        address,
        tripwire: 'none',
        programHex: tree.merkleRoot,
        merkleRoot: tree.merkleRoot,
        shrincsPkHex,
        p521PkHex,
        secpPkHex,
        hasKeyPath: false,
        tree,
        descriptor: `p2mr(and(pk_secp(${secpPkHex.slice(0, 10)}…), pk_p521(${p521PkHex.slice(0, 10)}…), shrincs(${shrincsPkHex.slice(0, 10)}…)))`
      };
    }

    if (outputType === 'p2mr-tri') {
      // 3-leaf P2MR: secp256k1 + P-521 + SHRINCS (with optional opt-in tripwire on ECC leaves)
      const leaves = [secpLeaf, p521Leaf, shrincsLeaf];
      const tree = buildP2MRTree(leaves);
      const address = encodeSegwitAddress(hrp, 2, tree.merkleRootBytes);
      return {
        outputType,
        witnessVersion: 2,
        hrp,
        address,
        tripwire,
        programHex: tree.merkleRoot,
        merkleRoot: tree.merkleRoot,
        shrincsPkHex,
        p521PkHex,
        secpPkHex,
        hasKeyPath: false,
        tree,
        descriptor: `p2mr(${tripwire !== 'none' ? `tripwire(${tripwire}), ` : ''}{pk_secp(${secpPkHex.slice(0, 10)}…), pk_p521(${p521PkHex.slice(0, 10)}…), shrincs(${shrincsPkHex.slice(0, 10)}…)})`
      };
    }

    if (outputType === 'p2mr-p521-shrincs') {
      // 2-leaf P2MR: P-521 + SHRINCS (no secp256k1!)
      const leaves = [p521Leaf, shrincsLeaf];
      const tree = buildP2MRTree(leaves);
      const address = encodeSegwitAddress(hrp, 2, tree.merkleRootBytes);
      return {
        outputType,
        witnessVersion: 2,
        hrp,
        address,
        tripwire,
        programHex: tree.merkleRoot,
        merkleRoot: tree.merkleRoot,
        shrincsPkHex,
        p521PkHex,
        secpPkHex: null,
        hasKeyPath: false,
        tree,
        descriptor: `p2mr(${tripwire === 'all-ecc' ? 'tripwire(all-ecc), ' : ''}{pk_p521(${p521PkHex.slice(0, 12)}…), shrincs(${shrincsPkHex.slice(0, 12)}…)})`
      };
    }

    if (outputType === 'p2mr-secp-shrincs') {
      // 2-leaf P2MR: secp256k1 + SHRINCS
      const leaves = [secpLeaf, shrincsLeaf];
      const tree = buildP2MRTree(leaves);
      const address = encodeSegwitAddress(hrp, 2, tree.merkleRootBytes);
      return {
        outputType,
        witnessVersion: 2,
        hrp,
        address,
        tripwire,
        programHex: tree.merkleRoot,
        merkleRoot: tree.merkleRoot,
        shrincsPkHex,
        p521PkHex: null,
        secpPkHex,
        hasKeyPath: false,
        tree,
        descriptor: `p2mr(${tripwire !== 'none' ? `tripwire(${tripwire}), ` : ''}{pk_secp(${secpPkHex.slice(0, 12)}…), shrincs(${shrincsPkHex.slice(0, 12)}…)})`
      };
    }

    if (outputType === 'p2mr-pure') {
      // Pure SHRINCS P2MR (zero ECC exposure)
      const leaves = [shrincsLeaf];
      const tree = buildP2MRTree(leaves);
      const address = encodeSegwitAddress(hrp, 2, tree.merkleRootBytes);
      return {
        outputType,
        witnessVersion: 2,
        hrp,
        address,
        tripwire: 'none',
        programHex: tree.merkleRoot,
        merkleRoot: tree.merkleRoot,
        shrincsPkHex,
        p521PkHex: null,
        secpPkHex: null,
        hasKeyPath: false,
        tree,
        descriptor: `p2mr(shrincs(${shrincsPkHex.slice(0, 16)}…))`
      };
    }

    if (outputType === 'p2tr') {
      // Existing Taproot (Witness v1, secp256k1 key-path only)
      const secpBytes = hexToBytes(secpPkHex);
      const tweaked = taggedHash('TapTweak', secpBytes);
      const address = encodeSegwitAddress(hrp, 1, tweaked);
      return {
        outputType: 'p2tr',
        witnessVersion: 1,
        hrp,
        address,
        tripwire: 'none',
        programHex: bytesToHex(tweaked),
        merkleRoot: null,
        shrincsPkHex: null,
        p521PkHex: null,
        secpPkHex,
        hasKeyPath: true,
        tree: null,
        descriptor: `tr(${secpPkHex.slice(0, 16)}…)`
      };
    }

    // Legacy P2WPKH (Witness v0)
    const hash160 = deriveHash160(seedPhrase, keyIndex);
    const address = encodeSegwitAddress(hrp, 0, hash160);
    return {
      outputType: 'p2wpkh',
      witnessVersion: 0,
      hrp,
      address,
      tripwire: 'none',
      programHex: bytesToHex(hash160),
      merkleRoot: null,
      shrincsPkHex: null,
      p521PkHex: null,
      secpPkHex,
      hasKeyPath: true,
      tree: null,
      descriptor: `wpkh(${secpPkHex.slice(0, 16)}…)`
    };
  }

  function classifyAddress(addr) {
    const decoded = decodeSegwitAddress(addr);
    if (!decoded) return { valid: false, label: 'Invalid Address' };
    if (decoded.witnessVersion === 2) {
      return {
        valid: true,
        witnessVersion: 2,
        type: 'p2mr',
        label: 'P2MR (Witness v2 · bc1z/tb1z)',
        network: decoded.hrp === 'bc' ? 'mainnet' : 'signet',
        quantumCapable: true,
        programHex: decoded.programHex
      };
    }
    if (decoded.witnessVersion === 1) {
      return {
        valid: true,
        witnessVersion: 1,
        type: 'p2tr',
        label: 'Taproot (Witness v1 · bc1p/tb1p)',
        network: decoded.hrp === 'bc' ? 'mainnet' : 'signet',
        quantumCapable: false,
        programHex: decoded.programHex
      };
    }
    if (decoded.witnessVersion === 0) {
      return {
        valid: true,
        witnessVersion: 0,
        type: decoded.program.length === 20 ? 'p2wpkh' : 'p2wsh',
        label: decoded.program.length === 20 ? 'Native SegWit P2WPKH (v0)' : 'Native SegWit P2WSH (v0)',
        network: decoded.hrp === 'bc' ? 'mainnet' : 'signet',
        quantumCapable: false,
        programHex: decoded.programHex
      };
    }
    return {
      valid: true,
      witnessVersion: decoded.witnessVersion,
      type: `v${decoded.witnessVersion}`,
      label: `SegWit v${decoded.witnessVersion}`,
      network: decoded.hrp === 'bc' ? 'mainnet' : 'signet',
      quantumCapable: false,
      programHex: decoded.programHex
    };
  }

  function generateQrSvg(text, accentColor) {
    const size = 25;
    const bits = concatBytes(sha256(text + '|qr1'), sha256(text + '|qr2'), sha256(text + '|qr3'));
    const grid = Array.from({ length: size }, () => Array(size).fill(false));

    function drawFinder(ox, oy) {
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          const border = x === 0 || x === 6 || y === 0 || y === 6;
          const center = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          grid[oy + y][ox + x] = border || center;
        }
      }
    }
    drawFinder(0, 0);
    drawFinder(size - 7, 0);
    drawFinder(0, size - 7);

    for (let y = -2; y <= 2; y++) {
      for (let x = -2; x <= 2; x++) {
        grid[size - 7 + y][size - 7 + x] = Math.abs(x) === 2 || Math.abs(y) === 2 || (x === 0 && y === 0);
      }
    }

    let bitIdx = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const inFinder =
          (x < 8 && y < 8) ||
          (x >= size - 8 && y < 8) ||
          (x < 8 && y >= size - 8) ||
          (x >= size - 9 && x <= size - 5 && y >= size - 9 && y <= size - 5);
        if (inFinder) continue;
        const byte = bits[(bitIdx >> 3) % bits.length];
        const bit = (byte >> (bitIdx & 7)) & 1;
        grid[y][x] = Boolean(bit ^ ((x + y) % 3 === 0 ? 1 : 0));
        bitIdx++;
      }
    }

    let rects = '';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (grid[y][x]) {
          const isFinderCore =
            (x >= 2 && x <= 4 && y >= 2 && y <= 4) ||
            (x >= size - 5 && x <= size - 3 && y >= 2 && y <= 4) ||
            (x >= 2 && x <= 4 && y >= size - 5 && y <= size - 3);
          const fill = isFinderCore ? (accentColor || '#10b981') : '#e5e7eb';
          rects += `<rect x="${x + 2}" y="${y + 2}" width="0.92" height="0.92" rx="0.18" fill="${fill}"/>`;
        }
      }
    }
    const vb = size + 4;
    return `<svg viewBox="0 0 ${vb} ${vb}" xmlns="http://www.w3.org/2000/svg" class="qr-svg" role="img" aria-label="Address QR code"><rect width="${vb}" height="${vb}" rx="2" fill="#0d121a"/>${rects}</svg>`;
  }

  function buildCustomP2MRVault({ network, seedPhrase, keyIndex, doors }) {
    const hrp = network === 'mainnet' ? 'bc' : 'tb';
    const shrincsPkHex = bytesToHex(deriveShrincsPubKey(seedPhrase, keyIndex));
    const p521PkHex = bytesToHex(deriveP521PubKey(seedPhrase, keyIndex));
    const secpPkHex = bytesToHex(deriveSecpPubKey(seedPhrase, keyIndex));

    const safeDoors = (doors && doors.length ? doors : [
      { id: 'd1', name: 'Path 1', locks: ['secp256k1'], tripwire: false }
    ]);

    const leaves = safeDoors.map((door, idx) => {
      const locks = door.locks && door.locks.length ? door.locks : ['shrincs'];
      const parts = [];
      const fullParts = [];
      let sigBytes = 0;
      let statelessSigBytes = 0;
      let scriptBytes = 0;
      const hasShrincs = locks.includes('shrincs');

      if (door.tripwire && (locks.includes('secp256k1') || locks.includes('p521'))) {
        if (locks.includes('secp256k1')) {
          parts.push('OP_TRIPWIRE_SECP_UNTRIPPED OP_VERIFY');
          fullParts.push('OP_TRIPWIRE_SECP_UNTRIPPED OP_VERIFY');
          scriptBytes += 4;
        }
        if (locks.includes('p521')) {
          parts.push('OP_TRIPWIRE_P521_UNTRIPPED OP_VERIFY');
          fullParts.push('OP_TRIPWIRE_P521_UNTRIPPED OP_VERIFY');
          scriptBytes += 4;
        }
      }

      locks.forEach((lk, lkIdx) => {
        const isLast = lkIdx === locks.length - 1;
        if (lk === 'secp256k1') {
          const op = isLast ? 'OP_CHECKSIG' : 'OP_CHECKSIGVERIFY';
          parts.push(`<${secpPkHex.slice(0, 8)}… (32B)> ${op}`);
          fullParts.push(`<${secpPkHex}> ${op}`);
          sigBytes += 64;
          statelessSigBytes += 64;
          scriptBytes += 34;
        } else if (lk === 'p521') {
          const op = isLast ? 'OP_CHECKSIG_P521' : 'OP_CHECKSIGVERIFY_P521';
          parts.push(`<${p521PkHex.slice(0, 8)}… (66B)> ${op}`);
          fullParts.push(`<${p521PkHex}> ${op}`);
          sigBytes += 132;
          statelessSigBytes += 132;
          scriptBytes += 68;
        } else if (lk === 'shrincs') {
          const op = isLast ? 'OP_CHECKSHRINCS' : 'OP_CHECKSHRINCSVERIFY';
          parts.push(`<${shrincsPkHex.slice(0, 8)}… (48B)> ${op}`);
          fullParts.push(`<${shrincsPkHex}> ${op}`);
          sigBytes += 324; // compact stateful slot #0 (324 B -> 548 B on subsequent uses)
          statelessSigBytes += 5777; // stateless SPHINCS+ fallback (seed-only restore)
          scriptBytes += 50;
        }
      });

      const scriptAsm = parts.join(' ');
      const fullScriptAsm = fullParts.join(' ');
      const hash = computeTapLeafHash(0xc0, fullScriptAsm);

      return {
        id: door.id || `door-${idx + 1}`,
        name: door.name || `Path ${idx + 1}`,
        locks,
        hasShrincs,
        tripwire: Boolean(door.tripwire),
        leafVersion: 0xc0,
        leafVersionHex: '0xc0',
        scriptAsm,
        fullScriptAsm,
        sigBytes,
        statelessSigBytes,
        scriptBytes,
        leafHash: bytesToHex(hash),
        leafHashBytes: hash
      };
    });

    // Build full binary Merkle tree levels (preserving every level for interactive visualization!)
    const levels = [leaves.map((l) => ({
      hash: l.leafHash,
      hashBytes: l.leafHashBytes,
      leafId: l.id,
      name: l.name,
      isLeaf: true
    }))];

    while (levels[levels.length - 1].length > 1) {
      const prev = levels[levels.length - 1];
      const next = [];
      for (let i = 0; i < prev.length; i += 2) {
        if (i + 1 < prev.length) {
          const hBytes = computeTapBranchHash(prev[i].hashBytes, prev[i + 1].hashBytes);
          next.push({
            hash: bytesToHex(hBytes),
            hashBytes: hBytes,
            leftIdx: i,
            rightIdx: i + 1,
            isLeaf: false
          });
        } else {
          next.push({
            hash: prev[i].hash,
            hashBytes: prev[i].hashBytes,
            leftIdx: i,
            rightIdx: null,
            promoted: true,
            isLeaf: false
          });
        }
      }
      levels.push(next);
    }

    const rootNode = levels[levels.length - 1][0];
    const depth = levels.length - 1;
    const address = encodeSegwitAddress(hrp, 2, rootNode.hashBytes);

    // Compute per-door spend vbytes (1-in 2-out standard spend) & exact Merkle proof sibling count
    const baseBytes = 10 + 41 + 43 + 43; // 137 B
    const enrichedLeaves = leaves.map((leaf, leafIdx) => {
      let idx = leafIdx;
      let proofSteps = 0;
      const proofHashes = [];
      for (let lv = 0; lv < levels.length - 1; lv++) {
        const pairIdx = idx % 2 === 0 ? idx + 1 : idx - 1;
        if (pairIdx < levels[lv].length) {
          proofSteps++;
          proofHashes.push({ level: lv, index: pairIdx, hash: levels[lv][pairIdx].hash });
        }
        idx = Math.floor(idx / 2);
      }
      const controlBlockBytes = 33 + proofSteps * 32;
      const witnessBytes = 2 + leaf.sigBytes + leaf.scriptBytes + controlBlockBytes + 4;
      const weight = baseBytes * 4 + witnessBytes;
      const vbytes = Math.ceil(weight / 4);
      const statelessWitnessBytes = 2 + leaf.statelessSigBytes + leaf.scriptBytes + controlBlockBytes + 4;
      const statelessWeight = baseBytes * 4 + statelessWitnessBytes;
      const statelessVbytes = Math.ceil(statelessWeight / 4);
      return {
        ...leaf,
        proofSteps,
        proofHashes,
        controlBlockBytes,
        witnessBytes,
        weight,
        vbytes,
        statelessWitnessBytes,
        statelessWeight,
        statelessVbytes
      };
    });

    return {
      address,
      hrp,
      witnessVersion: 2,
      merkleRoot: rootNode.hash,
      depth,
      levels,
      leaves: enrichedLeaves
    };
  }

  global.HashCoverCrypto = {
    sha256,
    sha256Hex,
    taggedHash,
    bytesToHex,
    hexToBytes,
    encodeSegwitAddress,
    decodeSegwitAddress,
    deriveShrincsPubKey,
    deriveP521PubKey,
    deriveSecpPubKey,
    buildOutputAddress,
    buildCustomP2MRVault,
    classifyAddress,
    generateQrSvg
  };
})(window);

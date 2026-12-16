<img src="assets/icon.svg" width="64" height="64" alt="">

# Hash Cover Wallet Prototype

An interactive, static HTML/CSS/JavaScript Bitcoin wallet prototype for exploring the UX of upgrading users from legacy **SegWit (`v0`)** and **Taproot (`v1`)** outputs into **Pay-to-Merkle-Root (`P2MR`, Witness `v2`, `bc1z` / `tb1z`)** outputs combining **`secp256k1`**, **`P-521` (`secp521r1`)**, **`SHRINCS`** hash-based post-quantum signatures, and **Opt-In Tripwires**.

Works seamlessly as a **full-screen desktop wallet** and adapts into a **mobile-native bottom-tab wallet** on phones (`<= 900px`). Zero build step — ready for static web deployment.

## What You Can Explore

- **Guided Upgrade to P2MR Wizard (`Upgrade to P2MR`)**
  - Select legacy `bc1q` (P2WPKH) and `bc1p` (Taproot) coins and migrate them into Witness v2 `bc1z`/`tb1z` P2MR outputs.
  - Compare four target P2MR policies (`secp256k1 + P-521 + SHRINCS`, `P-521 + SHRINCS`, `secp256k1 + SHRINCS`, and `Pure SHRINCS`).
  - Interactive fee & security trade-off table showing exact signature sizes, vBytes, and satoshi/USD costs across `secp256k1` (64 B), `P-521` (132 B), `SHRINCS Stateful` (324–548 B), and `SHRINCS Stateless` (5,777 B).
- **Opt-In Tripwire Explorer & Live Threat Simulator (`Tripwire Sim` & `Lab`)**
  - Configure **No Tripwire**, **secp256k1 Canary Tripwire**, or **Full ECC Tripwire (`secp256k1 + P-521`)** per output.
  - Flip the live simulator between **Healthy**, **secp256k1 Broken**, and **All ECC Broken (Q-Day)** to watch tripwired ECC leaves auto-lock while unguarded leaves expose funds.
- **Send & Signature Fee Lab (`Send & Fee Lab`)**
  - Spend coins using any enabled leaf (all standard leaf version `0xc0`, differentiated by opcode: `OP_CHECKSIG` for `secp256k1`, `OP_CHECKSIG_P521` for `P-521`, and `OP_CHECKSHRINCS` for `SHRINCS` stateful/stateless) with a live 4-way vByte / SegWit 1/4 witness-discount comparator and clickable Transaction & Witness Inspector.
- **Receive & P2MR Address Builder (`Receive & Builder`)**
  - Derives standards-compliant **Bech32 / Bech32m** addresses (`tb1z`/`bc1z`, `tb1p`/`bc1p`, `tb1q`/`bc1q`) using pure-JS SHA-256 tagged hashes (`TapLeaf`, `TapBranch`), renders live Merkle trees & QR codes, and includes a 1-click test faucet to fund new addresses.
- **SHRINCS Stateful Slots & Seed-Only Recovery (`Tripwire & SHRINCS Lab`)**
  - Visualizes the unbalanced XMSS-style stateful signature counter (`324 B → 548 B → ...`), lets you simulate device loss (state wipe → automatic **5,777 B** stateless SPHINCS+ fallback), and sweep recovered coins into a fresh stateful P2MR key.

## Run Locally

Open via any local static file server:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Deploy on the Web

Because this is pure HTML, CSS, and vanilla JavaScript with no build step, you can deploy the repository root directly to **GitHub Pages**, **Cloudflare Pages**, **Netlify**, or **Vercel**.

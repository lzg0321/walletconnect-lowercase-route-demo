# WalletConnect Lowercase Route Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a public GitHub Pages dApp demo that can connect to KuCoin Wallet through WalletConnect, reproduce lowercase `/wallet/walletconnect` deeplinks, and send an EIP-712 signature request.

**Architecture:** Use a small Vite + React app with a tested deeplink builder and tested EIP-712 payload generator. Handle WalletConnect v2 by subscribing to `display_uri`, wrapping the WC URI in KuCoin's browser-friendly `https://www.kucoin.com/web3?...&kc_app_url=...` launcher, and exposing both camelCase and lowercase route modes from the UI.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, WalletConnect Ethereum Provider

---

### Task 1: Tooling And Failing Tests

**Files:**
- Modify: `package.json`
- Create: `src/lib/deeplink.ts`
- Create: `src/lib/eip712.ts`
- Create: `src/lib/__tests__/deeplink.test.ts`
- Create: `src/lib/__tests__/eip712.test.ts`

- [ ] Add Vitest and WalletConnect dependencies.
- [ ] Write failing tests for normal/lowercase deeplink generation and typed-data payload generation.
- [ ] Run the targeted tests and confirm they fail for the missing implementation.
- [ ] Implement the minimal helpers.
- [ ] Re-run the targeted tests and confirm they pass.

### Task 2: Demo UI And WalletConnect Flow

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.css`
- Modify: `src/index.css`
- Modify: `src/main.tsx`

- [ ] Replace the Vite starter UI with a single-screen connection workbench.
- [ ] Add editable fields for projectId, app URL metadata, route mode, and launch URL preview.
- [ ] Initialize `@walletconnect/ethereum-provider`, listen for `display_uri`, and launch KuCoin Wallet using either `walletConnect` or `walletconnect`.
- [ ] Add a connected state with address, chain ID, raw WC URI, launch URL, and event logs.
- [ ] Add an EIP-712 sign button that sends `eth_signTypedData_v4` against the connected account.

### Task 3: Shipping And Verification

**Files:**
- Modify: `README.md`
- Create: `.github/workflows/deploy.yml`

- [ ] Add build/lint/test scripts and GitHub Pages deployment.
- [ ] Document local dev, GitHub Pages publish, and mobile verification steps.
- [ ] Run lint, tests, and production build.
- [ ] Publish to the public GitHub repo over HTTPS.
- [ ] Verify the live site with agent-browser and record the final URL.

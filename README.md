# WalletConnect Lowercase Route Demo

Minimal mobile-first dApp for reproducing KuCoin Wallet deeplink casing behavior.

The page does three things:

1. Starts a real WalletConnect v2 pairing request
2. Launches KuCoin Wallet with either `/wallet/walletConnect` or `/wallet/walletconnect`
3. Sends an `eth_signTypedData_v4` EIP-712 request after the wallet is connected

## Local development

```bash
npm install
npm run dev
```

Open the printed localhost URL in your browser. The page defaults to:

- `projectId`: `86815d03a2fd486b2f6f971e345dfca5`
- normal route: `/wallet/walletConnect`
- lowercase route: `/wallet/walletconnect`

## Scripts

```bash
npm test
npm run lint
npm run build
```

## GitHub Pages

This repo is configured for GitHub Pages under:

`https://lzg0321.github.io/walletconnect-lowercase-route-demo/`

The deploy workflow:

1. installs dependencies
2. runs tests
3. builds the static site
4. publishes `dist/` to GitHub Pages

## Mobile verification flow

1. Open the GitHub Pages URL in a mobile browser.
2. Tap `Connect with /wallet/walletConnect` to confirm the normal route works.
3. Tap `Connect with /wallet/walletconnect` to reproduce the lowercase route.
4. Approve the WalletConnect session in KuCoin Wallet.
5. Return to the browser and tap `Sign EIP-712 payload`.
6. Approve the signature request in KuCoin Wallet.
7. Inspect the page logs for the raw `display_uri`, native deeplink, browser launcher URL, and signature result.

## Notes

- On mobile, the page first tries the raw `kucoin://` deeplink and then falls back to the KuCoin browser launcher URL.
- On desktop, the page only previews the generated launch URLs so you can copy them to a phone or inspect the emitted WalletConnect URI.
- If you change the `projectId` while a session is active, disconnect first so the provider can be rebuilt with the new value.

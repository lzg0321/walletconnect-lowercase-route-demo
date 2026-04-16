import { describe, expect, it } from 'vitest'

import {
  DEFAULT_NORMAL_ROUTE_PATH,
  DEFAULT_LOWERCASE_ROUTE_PATH,
  DEFAULT_LOWERCASE_SLASH_ROUTE_PATH,
  buildKuCoinLauncherUrl,
  buildKuCoinNativeUrl,
  getRoutePathForMode,
} from '../deeplink'

describe('deeplink helpers', () => {
  const walletUri =
    'wc:9d89f3c7f8fa95c7cb7fe4f52d9911111111111111111111111111111111111@2?relay-protocol=irn&symKey=sampleSymKey'

  it('returns the camelCase WalletConnect route for normal mode', () => {
    expect(getRoutePathForMode('normal')).toBe(DEFAULT_NORMAL_ROUTE_PATH)
  })

  it('returns the lowercase route for reproduce mode', () => {
    expect(getRoutePathForMode('lowercase')).toBe(DEFAULT_LOWERCASE_ROUTE_PATH)
  })

  it('returns the lowercase route with a trailing slash for slash mode', () => {
    expect(getRoutePathForMode('lowercaseSlash')).toBe(
      DEFAULT_LOWERCASE_SLASH_ROUTE_PATH,
    )
  })

  it('builds a direct native KuCoin URL with the encoded wallet uri', () => {
    const nativeUrl = buildKuCoinNativeUrl({
      routePath: DEFAULT_LOWERCASE_ROUTE_PATH,
      walletUri,
    })

    expect(nativeUrl).toContain('kucoin:///wallet/walletconnect?uri=')
    expect(nativeUrl).toContain(encodeURIComponent(walletUri))
  })

  it('builds a direct native KuCoin URL for the lowercase slash case', () => {
    const nativeUrl = buildKuCoinNativeUrl({
      routePath: DEFAULT_LOWERCASE_SLASH_ROUTE_PATH,
      walletUri,
    })

    expect(nativeUrl).toContain('kucoin:///wallet/walletconnect/?uri=')
    expect(nativeUrl).toContain(encodeURIComponent(walletUri))
  })

  it('wraps the native URL with the browser-friendly KuCoin launcher URL', () => {
    const launcherUrl = buildKuCoinLauncherUrl({
      routePath: DEFAULT_NORMAL_ROUTE_PATH,
      walletUri,
    })

    expect(launcherUrl).toContain(
      'https://www.kucoin.com/web3?scene=deeplink_web3_wallet&kc_app_url=',
    )

    const encodedNativeUrl = launcherUrl.split('kc_app_url=')[1]

    expect(decodeURIComponent(encodedNativeUrl)).toBe(
      buildKuCoinNativeUrl({
        routePath: DEFAULT_NORMAL_ROUTE_PATH,
        walletUri,
      }),
    )
  })
})

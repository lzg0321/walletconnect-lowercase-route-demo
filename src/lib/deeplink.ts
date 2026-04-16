export const DEFAULT_NORMAL_ROUTE_PATH = '/wallet/walletConnect'
export const DEFAULT_LOWERCASE_ROUTE_PATH = '/wallet/walletconnect'
export const DEFAULT_LOWERCASE_SLASH_ROUTE_PATH = '/wallet/walletconnect/'
export const KUCOIN_NATIVE_SCHEME = 'kucoin://'
export const KUCOIN_BROWSER_LAUNCHER =
  'https://www.kucoin.com/web3?scene=deeplink_web3_wallet&kc_app_url='

export type RouteMode = 'normal' | 'lowercase' | 'lowercaseSlash'

type BuildUrlArgs = {
  routePath: string
  walletUri: string
}

export function getRoutePathForMode(mode: RouteMode): string {
  if (mode === 'lowercase') {
    return DEFAULT_LOWERCASE_ROUTE_PATH
  }

  if (mode === 'lowercaseSlash') {
    return DEFAULT_LOWERCASE_SLASH_ROUTE_PATH
  }

  return DEFAULT_NORMAL_ROUTE_PATH
}

export function buildKuCoinNativeUrl({
  routePath,
  walletUri,
}: BuildUrlArgs): string {
  const normalizedRoutePath = routePath.startsWith('/')
    ? routePath
    : `/${routePath}`

  return `${KUCOIN_NATIVE_SCHEME}${normalizedRoutePath}?uri=${encodeURIComponent(walletUri)}`
}

export function buildKuCoinLauncherUrl(args: BuildUrlArgs): string {
  const nativeUrl = buildKuCoinNativeUrl(args)

  return `${KUCOIN_BROWSER_LAUNCHER}${encodeURIComponent(nativeUrl)}`
}

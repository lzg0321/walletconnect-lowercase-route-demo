export const DEFAULT_NORMAL_ROUTE_PATH = '/wallet/walletConnect'
export const DEFAULT_LOWERCASE_ROUTE_PATH = '/wallet/walletconnect'
export const KUCOIN_NATIVE_SCHEME = 'kucoin://'
export const KUCOIN_BROWSER_LAUNCHER =
  'https://www.kucoin.com/web3?scene=deeplink_web3_wallet&kc_app_url='

export type RouteMode = 'normal' | 'lowercase'

type BuildUrlArgs = {
  routePath: string
  walletUri: string
}

export function getRoutePathForMode(mode: RouteMode): string {
  return mode === 'lowercase'
    ? DEFAULT_LOWERCASE_ROUTE_PATH
    : DEFAULT_NORMAL_ROUTE_PATH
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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import './App.css'
import {
  DEFAULT_LOWERCASE_ROUTE_PATH,
  DEFAULT_LOWERCASE_SLASH_ROUTE_PATH,
  DEFAULT_NORMAL_ROUTE_PATH,
  buildKuCoinLauncherUrl,
  buildKuCoinNativeUrl,
  type RouteMode,
} from './lib/deeplink'
import { createSignTypedDataV4Params } from './lib/eip712'

type WalletConnectProvider = InstanceType<
  (typeof import('@walletconnect/ethereum-provider'))['EthereumProvider']
>
type LogLevel = 'info' | 'success' | 'error'

type LogEntry = {
  id: number
  level: LogLevel
  message: string
  time: string
}

const DEFAULT_PROJECT_ID = '86815d03a2fd486b2f6f971e345dfca5'
const STORAGE_PREFIX = 'wc-lowercase-demo'
const FEATURE_IMAGE =
  'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?auto=format&fit=crop&w=1200&q=80'
const SUPPORTED_CHAINS: [number, ...number[]] = [1, 137]

let nextLogId = 1

function readStoredValue(key: string, fallback: string): string {
  if (typeof window === 'undefined') {
    return fallback
  }

  return window.localStorage.getItem(key) ?? fallback
}

function createLogEntry(message: string, level: LogLevel = 'info'): LogEntry {
  return {
    id: nextLogId++,
    level,
    message,
    time: new Date().toLocaleTimeString('en-US', { hour12: false }),
  }
}

function formatError(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }

  return String(error)
}

function normalizeChainId(chainId: number | string | null | undefined): number | null {
  if (typeof chainId === 'number' && Number.isFinite(chainId)) {
    return chainId
  }

  if (typeof chainId === 'string') {
    const normalized = chainId.startsWith('0x')
      ? Number.parseInt(chainId, 16)
      : Number.parseInt(chainId, 10)

    return Number.isFinite(normalized) ? normalized : null
  }

  return null
}

function normalizeRoutePath(routePath: string, fallback: string): string {
  const trimmed = routePath.trim() || fallback

  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`
}

function shortenValue(value: string | null, head = 8, tail = 6): string {
  if (!value) {
    return 'Not connected'
  }

  if (value.length <= head + tail) {
    return value
  }

  return `${value.slice(0, head)}...${value.slice(-tail)}`
}

function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') {
    return false
  }

  return /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent)
}

function launchWalletFromBrowser(
  nativeUrl: string,
  launcherUrl: string,
  log: (message: string, level?: LogLevel) => void,
) {
  if (typeof window === 'undefined') {
    return
  }

  log('Trying direct KuCoin deeplink first.', 'info')
  window.location.assign(nativeUrl)

  window.setTimeout(() => {
    if (document.visibilityState === 'visible') {
      log('Browser stayed visible, falling back to the KuCoin web launcher.', 'info')
      window.location.assign(launcherUrl)
    }
  }, 1200)
}

function App() {
  const [projectId, setProjectId] = useState(() =>
    readStoredValue(`${STORAGE_PREFIX}:projectId`, DEFAULT_PROJECT_ID),
  )
  const [normalRoutePath, setNormalRoutePath] = useState(() =>
    readStoredValue(`${STORAGE_PREFIX}:normalRoute`, DEFAULT_NORMAL_ROUTE_PATH),
  )
  const [lowercaseRoutePath, setLowercaseRoutePath] = useState(() =>
    readStoredValue(
      `${STORAGE_PREFIX}:lowercaseRoute`,
      DEFAULT_LOWERCASE_ROUTE_PATH,
    ),
  )
  const [lowercaseSlashRoutePath, setLowercaseSlashRoutePath] = useState(() =>
    readStoredValue(
      `${STORAGE_PREFIX}:lowercaseSlashRoute`,
      DEFAULT_LOWERCASE_SLASH_ROUTE_PATH,
    ),
  )
  const [selectedRouteMode, setSelectedRouteMode] = useState<RouteMode>('normal')
  const [account, setAccount] = useState<string | null>(null)
  const [walletName, setWalletName] = useState<string | null>(null)
  const [chainId, setChainId] = useState<number | null>(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [isSigning, setIsSigning] = useState(false)
  const [lastWalletUri, setLastWalletUri] = useState('')
  const [nativeUrl, setNativeUrl] = useState('')
  const [launcherUrl, setLauncherUrl] = useState('')
  const [signature, setSignature] = useState('')
  const [logs, setLogs] = useState<LogEntry[]>([
    createLogEntry(
      'Ready. Choose a route mode to start a WalletConnect pairing.',
      'info',
    ),
  ])

  const providerRef = useRef<WalletConnectProvider | null>(null)
  const activeProjectIdRef = useRef('')
  const pendingRouteModeRef = useRef<RouteMode>('normal')

  const pageUrl = useMemo(() => {
    if (typeof window === 'undefined') {
      return ''
    }

    return new URL(import.meta.env.BASE_URL, window.location.origin).toString()
  }, [])

  const iconUrl = useMemo(() => {
    if (typeof window === 'undefined') {
      return ''
    }

    return new URL(`${import.meta.env.BASE_URL}favicon.svg`, window.location.origin)
      .toString()
  }, [])

  const currentRoutePath = useMemo(
    () => {
      if (selectedRouteMode === 'lowercase') {
        return normalizeRoutePath(
          lowercaseRoutePath,
          DEFAULT_LOWERCASE_ROUTE_PATH,
        )
      }

      if (selectedRouteMode === 'lowercaseSlash') {
        return normalizeRoutePath(
          lowercaseSlashRoutePath,
          DEFAULT_LOWERCASE_SLASH_ROUTE_PATH,
        )
      }

      return normalizeRoutePath(normalRoutePath, DEFAULT_NORMAL_ROUTE_PATH)
    },
    [
      lowercaseRoutePath,
      lowercaseSlashRoutePath,
      normalRoutePath,
      selectedRouteMode,
    ],
  )

  const appendLog = useCallback((message: string, level: LogLevel = 'info') => {
    setLogs((current) => [createLogEntry(message, level), ...current].slice(0, 40))
  }, [])

  const syncFromProvider = useCallback(
    (provider: WalletConnectProvider) => {
      const nextAccount = provider.accounts[0] ?? null
      const nextChainId = normalizeChainId(provider.chainId)

      setAccount(nextAccount)
      setChainId(nextChainId)
      setWalletName(provider.session?.peer.metadata.name ?? null)
    },
    [],
  )

  const ensureProvider = useCallback(async () => {
    const trimmedProjectId = projectId.trim()

    if (!trimmedProjectId) {
      throw new Error('Project ID is required before connecting.')
    }

    if (
      providerRef.current &&
      activeProjectIdRef.current === trimmedProjectId
    ) {
      return providerRef.current
    }

    if (
      providerRef.current?.session &&
      activeProjectIdRef.current !== trimmedProjectId
    ) {
      appendLog(
        'Project ID changed, but the current WalletConnect session is still active. Disconnect first to rebuild the provider.',
      )

      return providerRef.current
    }

    const { EthereumProvider } = await import('@walletconnect/ethereum-provider')

    const provider = await EthereumProvider.init({
      projectId: trimmedProjectId,
      optionalChains: SUPPORTED_CHAINS,
      showQrModal: false,
      metadata: {
        name: 'WalletConnect Lowercase Route Demo',
        description:
          'Connect KuCoin Wallet from a mobile browser and compare walletConnect, walletconnect, and walletconnect slash deeplinks.',
        url: pageUrl,
        icons: iconUrl ? [iconUrl] : [],
      },
    })

    provider.on('display_uri', (uri: string) => {
      const routePath =
        pendingRouteModeRef.current === 'lowercase'
          ? normalizeRoutePath(lowercaseRoutePath, DEFAULT_LOWERCASE_ROUTE_PATH)
          : pendingRouteModeRef.current === 'lowercaseSlash'
            ? normalizeRoutePath(
                lowercaseSlashRoutePath,
                DEFAULT_LOWERCASE_SLASH_ROUTE_PATH,
              )
            : normalizeRoutePath(normalRoutePath, DEFAULT_NORMAL_ROUTE_PATH)

      const nextNativeUrl = buildKuCoinNativeUrl({
        routePath,
        walletUri: uri,
      })
      const nextLauncherUrl = buildKuCoinLauncherUrl({
        routePath,
        walletUri: uri,
      })

      setLastWalletUri(uri)
      setNativeUrl(nextNativeUrl)
      setLauncherUrl(nextLauncherUrl)
      appendLog(`display_uri received. Route path: ${routePath}`)

      if (isMobileBrowser()) {
        launchWalletFromBrowser(nextNativeUrl, nextLauncherUrl, appendLog)
      } else {
        appendLog(
          'Desktop browser detected. Use the generated launch links on your phone or open this page from mobile.',
        )
      }
    })

    provider.on('connect', () => {
      syncFromProvider(provider)
      setIsConnecting(false)
      appendLog('WalletConnect session established.', 'success')
    })

    provider.on('accountsChanged', (accounts: string[]) => {
      syncFromProvider(provider)
      appendLog(
        accounts[0]
          ? `Connected account updated: ${accounts[0]}`
          : 'Wallet cleared the connected account.',
      )
    })

    provider.on('chainChanged', (nextChainId: string) => {
      const normalized = normalizeChainId(nextChainId)

      setChainId(normalized)
      appendLog(`Chain changed to ${normalized ?? nextChainId}.`)
    })

    provider.on('disconnect', (reason: unknown) => {
      setAccount(null)
      setWalletName(null)
      setChainId(null)
      setIsConnecting(false)
      appendLog(`Wallet disconnected: ${formatError(reason)}`, 'error')
    })

    provider.on('session_delete', () => {
      setAccount(null)
      setWalletName(null)
      setChainId(null)
      appendLog('Session deleted by the wallet.', 'error')
    })

    providerRef.current = provider
    activeProjectIdRef.current = trimmedProjectId
    syncFromProvider(provider)
    appendLog(`WalletConnect provider initialized for project ${trimmedProjectId}.`)

    return provider
  }, [
    appendLog,
    iconUrl,
    lowercaseRoutePath,
    lowercaseSlashRoutePath,
    normalRoutePath,
    pageUrl,
    projectId,
    syncFromProvider,
  ])

  const connectWithMode = useCallback(
    async (mode: RouteMode) => {
      setSelectedRouteMode(mode)
      pendingRouteModeRef.current = mode
      setIsConnecting(true)
      setSignature('')

      const routePath =
        mode === 'lowercase'
          ? normalizeRoutePath(lowercaseRoutePath, DEFAULT_LOWERCASE_ROUTE_PATH)
          : mode === 'lowercaseSlash'
            ? normalizeRoutePath(
                lowercaseSlashRoutePath,
                DEFAULT_LOWERCASE_SLASH_ROUTE_PATH,
              )
          : normalizeRoutePath(normalRoutePath, DEFAULT_NORMAL_ROUTE_PATH)

      appendLog(`Starting pairing with route ${routePath}.`)

      try {
        const provider = await ensureProvider()

        if (provider.session && provider.accounts.length > 0) {
          syncFromProvider(provider)
          appendLog('Reused the existing WalletConnect session.', 'success')
          setIsConnecting(false)
          return
        }

        await provider.connect()
        syncFromProvider(provider)
      } catch (error) {
      appendLog(`Connect failed: ${formatError(error)}`, 'error')
        setIsConnecting(false)
      }
    },
    [
      appendLog,
      ensureProvider,
      lowercaseRoutePath,
      lowercaseSlashRoutePath,
      normalRoutePath,
      syncFromProvider,
    ],
  )

  const signTypedData = useCallback(async () => {
    if (!providerRef.current || !account) {
      appendLog('Connect a wallet before requesting an EIP-712 signature.', 'error')
      return
    }

    const effectiveChainId = chainId ?? 1
    const params = createSignTypedDataV4Params({
      account,
      chainId: effectiveChainId,
      routeMode: selectedRouteMode,
    })

    setIsSigning(true)
    appendLog(
      `Requesting eth_signTypedData_v4 on chain ${effectiveChainId} for ${account}.`,
    )

    try {
      const nextSignature = await providerRef.current.request<string>({
        method: 'eth_signTypedData_v4',
        params,
      })

      setSignature(nextSignature)
      appendLog('EIP-712 signature completed.', 'success')
    } catch (error) {
      appendLog(`EIP-712 signature failed: ${formatError(error)}`, 'error')
    } finally {
      setIsSigning(false)
    }
  }, [account, appendLog, chainId, selectedRouteMode])

  const disconnectWallet = useCallback(async () => {
    if (!providerRef.current) {
      return
    }

    try {
      await providerRef.current.disconnect()
      providerRef.current = null
      activeProjectIdRef.current = ''
      setAccount(null)
      setWalletName(null)
      setChainId(null)
      setLastWalletUri('')
      setNativeUrl('')
      setLauncherUrl('')
      setSignature('')
      appendLog('Disconnected the current WalletConnect session.')
    } catch (error) {
      appendLog(`Disconnect failed: ${formatError(error)}`, 'error')
    }
  }, [appendLog])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    window.localStorage.setItem(`${STORAGE_PREFIX}:projectId`, projectId)
  }, [projectId])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    window.localStorage.setItem(`${STORAGE_PREFIX}:normalRoute`, normalRoutePath)
  }, [normalRoutePath])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    window.localStorage.setItem(
      `${STORAGE_PREFIX}:lowercaseRoute`,
      lowercaseRoutePath,
    )
  }, [lowercaseRoutePath])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    window.localStorage.setItem(
      `${STORAGE_PREFIX}:lowercaseSlashRoute`,
      lowercaseSlashRoutePath,
    )
  }, [lowercaseSlashRoutePath])

  useEffect(() => {
    const syncOnReturn = () => {
      if (document.visibilityState === 'visible' && providerRef.current) {
        syncFromProvider(providerRef.current)
      }
    }

    document.addEventListener('visibilitychange', syncOnReturn)
    window.addEventListener('focus', syncOnReturn)

    return () => {
      document.removeEventListener('visibilitychange', syncOnReturn)
      window.removeEventListener('focus', syncOnReturn)
    }
  }, [syncFromProvider])

  return (
    <main className="app-shell">
      <section className="hero-band">
        <div className="hero-copy">
          <p className="eyebrow">WalletConnect mobile reproduction</p>
          <h1>Connect KuCoin Wallet, then flip the route casing.</h1>
          <p className="hero-text">
            Pair from a mobile browser, compare
            <code>/wallet/walletConnect</code> against
            <code>/wallet/walletconnect</code> and
            <code>/wallet/walletconnect/</code>, then send a real EIP-712 request.
          </p>
          <div className="button-row hero-actions">
            <button
              className="primary"
              onClick={() => connectWithMode('normal')}
              disabled={isConnecting}
            >
              {isConnecting && selectedRouteMode === 'normal'
                ? 'Launching normal route...'
                : 'Connect with /wallet/walletConnect'}
            </button>
            <button
              className="secondary"
              onClick={() => connectWithMode('lowercase')}
              disabled={isConnecting}
            >
              {isConnecting && selectedRouteMode === 'lowercase'
                ? 'Launching lowercase route...'
                : 'Connect with /wallet/walletconnect'}
            </button>
            <button
              className="secondary"
              onClick={() => connectWithMode('lowercaseSlash')}
              disabled={isConnecting}
            >
              {isConnecting && selectedRouteMode === 'lowercaseSlash'
                ? 'Launching lowercase slash route...'
                : 'Connect with /wallet/walletconnect/'}
            </button>
          </div>
          <dl className="hero-facts">
            <div>
              <dt>Status</dt>
              <dd>{account ? 'Connected' : isConnecting ? 'Pairing' : 'Idle'}</dd>
            </div>
            <div>
              <dt>Route</dt>
              <dd>{currentRoutePath}</dd>
            </div>
            <div>
              <dt>Browser</dt>
              <dd>{isMobileBrowser() ? 'Mobile auto-launch on' : 'Desktop preview only'}</dd>
            </div>
          </dl>
        </div>
        <div className="hero-media">
          <img
            src={FEATURE_IMAGE}
            alt="Close-up phone screen with crypto market candles."
          />
        </div>
      </section>

      <section className="workspace">
        <div className="control-surface">
          <div className="section-heading">
            <p className="eyebrow">Setup</p>
            <h2>Connection inputs</h2>
          </div>

          <label className="field">
            <span>WalletConnect Project ID</span>
            <input
              value={projectId}
              onChange={(event) => setProjectId(event.target.value)}
              placeholder="Enter your WalletConnect projectId"
            />
          </label>

          <div className="field-grid route-grid">
            <label className="field">
              <span>Normal route path</span>
              <input
                value={normalRoutePath}
                onChange={(event) => setNormalRoutePath(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Lowercase route path</span>
              <input
                value={lowercaseRoutePath}
                onChange={(event) => setLowercaseRoutePath(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Lowercase slash route path</span>
              <input
                value={lowercaseSlashRoutePath}
                onChange={(event) =>
                  setLowercaseSlashRoutePath(event.target.value)
                }
              />
            </label>
          </div>

          <div className="hint-grid">
            <div>
              <span className="hint-label">Metadata URL</span>
              <code>{pageUrl || 'Unavailable outside the browser'}</code>
            </div>
            <div>
              <span className="hint-label">Supported chains</span>
              <code>{SUPPORTED_CHAINS.join(', ')}</code>
            </div>
          </div>

          <div className="button-row compact">
            <button
              className="secondary"
              onClick={signTypedData}
              disabled={!account || isSigning}
            >
              {isSigning ? 'Waiting for signature...' : 'Sign EIP-712 payload'}
            </button>
            <button
              className="ghost"
              onClick={disconnectWallet}
              disabled={!providerRef.current}
            >
              Disconnect
            </button>
          </div>

          <div className="section-heading compact-top">
            <p className="eyebrow">Session</p>
            <h2>Current wallet state</h2>
          </div>

          <div className="status-grid">
            <div className="status-item">
              <span className="status-label">Wallet</span>
              <strong>{walletName ?? 'Waiting for session approval'}</strong>
            </div>
            <div className="status-item">
              <span className="status-label">Account</span>
              <strong>{shortenValue(account)}</strong>
            </div>
            <div className="status-item">
              <span className="status-label">Chain ID</span>
              <strong>{chainId ?? 'Unknown'}</strong>
            </div>
            <div className="status-item">
              <span className="status-label">Active route mode</span>
              <strong>{selectedRouteMode}</strong>
            </div>
          </div>
        </div>

        <div className="log-surface">
          <div className="section-heading">
            <p className="eyebrow">Outputs</p>
            <h2>WalletConnect payloads and launch URLs</h2>
          </div>

          <div className="payload-block">
            <span className="hint-label">Raw WalletConnect URI</span>
            <textarea
              readOnly
              value={lastWalletUri}
              placeholder="The display_uri event will appear here once pairing starts."
            />
          </div>

          <div className="payload-block">
            <span className="hint-label">Native KuCoin deeplink</span>
            <textarea
              readOnly
              value={nativeUrl}
              placeholder="kucoin:///wallet/walletConnect?uri=..."
            />
          </div>

          <div className="payload-block">
            <span className="hint-label">Browser launcher URL</span>
            <textarea
              readOnly
              value={launcherUrl}
              placeholder="https://www.kucoin.com/web3?scene=deeplink_web3_wallet&kc_app_url=..."
            />
          </div>

          <div className="link-row">
            <a
              className={nativeUrl ? 'link-button active' : 'link-button'}
              href={nativeUrl || '#'}
              target="_blank"
              rel="noreferrer"
            >
              Open native URL
            </a>
            <a
              className={launcherUrl ? 'link-button active' : 'link-button'}
              href={launcherUrl || '#'}
              target="_blank"
              rel="noreferrer"
            >
              Open browser launcher
            </a>
          </div>

          <div className="payload-block">
            <span className="hint-label">Latest EIP-712 signature</span>
            <textarea
              readOnly
              value={signature}
              placeholder="Successful eth_signTypedData_v4 results will land here."
            />
          </div>

          <div className="section-heading compact-top">
            <p className="eyebrow">Event log</p>
            <h2>Recent activity</h2>
          </div>

          <ol className="log-list">
            {logs.map((entry) => (
              <li key={entry.id} className={`log-item ${entry.level}`}>
                <span className="log-time">{entry.time}</span>
                <span className="log-message">{entry.message}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  )
}

export default App

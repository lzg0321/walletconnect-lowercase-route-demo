import type { RouteMode } from './deeplink'

type CreateTypedDataArgs = {
  account: string
  chainId: number
  routeMode: RouteMode
}

type DemoTypedData = {
  types: {
    EIP712Domain: Array<{ name: string; type: string }>
    DemoMessage: Array<{ name: string; type: string }>
  }
  primaryType: 'DemoMessage'
  domain: {
    name: string
    version: string
    chainId: number
    verifyingContract: string
  }
  message: {
    contents: string
    wallet: string
    routeMode: RouteMode
  }
}

export function createDemoTypedData({
  account,
  chainId,
  routeMode,
}: CreateTypedDataArgs): DemoTypedData {
  return {
    types: {
      EIP712Domain: [
        { name: 'name', type: 'string' },
        { name: 'version', type: 'string' },
        { name: 'chainId', type: 'uint256' },
        { name: 'verifyingContract', type: 'address' },
      ],
      DemoMessage: [
        { name: 'contents', type: 'string' },
        { name: 'wallet', type: 'address' },
        { name: 'routeMode', type: 'string' },
      ],
    },
    primaryType: 'DemoMessage',
    domain: {
      name: 'KuCoin Wallet Route Demo',
      version: '1',
      chainId,
      verifyingContract: '0xCcCCccccCCCCcCCCCCCcCcCccCcCCCcCcccccccC',
    },
    message: {
      contents:
        'Sign this typed data to confirm WalletConnect routing behavior.',
      wallet: account,
      routeMode,
    },
  }
}

export function createSignTypedDataV4Params(args: CreateTypedDataArgs) {
  const typedData = createDemoTypedData(args)

  return [args.account, JSON.stringify(typedData)] as const
}

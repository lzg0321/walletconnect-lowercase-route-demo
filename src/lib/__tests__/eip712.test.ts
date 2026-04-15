import { describe, expect, it } from 'vitest'

import {
  createDemoTypedData,
  createSignTypedDataV4Params,
} from '../eip712'

describe('EIP-712 helpers', () => {
  it('creates deterministic typed data for the connected account', () => {
    const typedData = createDemoTypedData({
      account: '0x1111111111111111111111111111111111111111',
      chainId: 137,
      routeMode: 'lowercase',
    })

    expect(typedData.primaryType).toBe('DemoMessage')
    expect(typedData.domain.name).toBe('KuCoin Wallet Route Demo')
    expect(typedData.domain.chainId).toBe(137)
    expect(typedData.message.routeMode).toBe('lowercase')
    expect(typedData.message.wallet).toBe(
      '0x1111111111111111111111111111111111111111',
    )
  })

  it('serializes eth_signTypedData_v4 params as account + json payload', () => {
    const params = createSignTypedDataV4Params({
      account: '0x2222222222222222222222222222222222222222',
      chainId: 1,
      routeMode: 'normal',
    })

    expect(params[0]).toBe('0x2222222222222222222222222222222222222222')
    expect(typeof params[1]).toBe('string')
    expect(params[1]).toContain('"routeMode":"normal"')
    expect(params[1]).toContain('"chainId":1')
  })
})

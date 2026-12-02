import crypto from 'crypto'
import { ProviderError } from '../crypto/providers/types'
import { createOkx, okxBaseUrlFromEnv, sign } from './okx'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const CREDS = { apiKey: 'key-123', apiSecret: 'secret-456', passphrase: 'pass-789' }
const NOW = Date.UTC(2026, 11, 1, 10, 0, 0)

const ok = (data: unknown[]) => ({ code: '0', msg: '', data })

const INDEX = ok([
  { instId: 'BTC-USD', idxPx: '60000' },
  { instId: 'ETH-USD', idxPx: '1750' },
  { instId: 'OKB-USD', idxPx: '50' },
  { instId: 'BTC-USDT', idxPx: '60010' }, // not quoted in USD: must be ignored
])

interface Fixtures {
  trading?: unknown
  funding?: unknown
  savings?: unknown
  index?: unknown
}

/** Answers the four OKX endpoints from fixtures and records every call. */
function okx(f: Fixtures = {}) {
  const calls: Array<{ url: string; init: RequestInit }> = []
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    if (url.includes('/account/balance')) return json(f.trading ?? ok([{ details: [] }]))
    if (url.includes('/asset/balances')) return json(f.funding ?? ok([]))
    if (url.includes('/finance/savings/balance')) return json(f.savings ?? ok([]))
    if (url.includes('/market/index-tickers')) return json(f.index ?? INDEX)
    return json({}, 404)
  }) as unknown as typeof fetch
  return { fetch: impl, calls }
}

describe('sign', () => {
  it('is base64(HMAC-SHA256(timestamp + METHOD + path + body)) with the secret used as typed', () => {
    const ts = '2026-12-01T10:00:00.000Z'
    const expected = crypto.createHmac('sha256', 'secret-456').update(`${ts}GET/api/v5/account/balance`).digest('base64')
    expect(sign(ts, 'GET', '/api/v5/account/balance', '', 'secret-456')).toBe(expected)
  })

  it('covers the query string, so changing it changes the signature', () => {
    const ts = '2026-12-01T10:00:00.000Z'
    expect(sign(ts, 'GET', '/a?x=1', '', 's')).not.toBe(sign(ts, 'GET', '/a?x=2', '', 's'))
  })
})

describe('okxBaseUrlFromEnv', () => {
  it('is undefined (the default host) when unset or blank', () => {
    expect(okxBaseUrlFromEnv({})).toBeUndefined()
    expect(okxBaseUrlFromEnv({ OKX_BASE_URL: '  ' })).toBeUndefined()
  })

  it('keeps only the origin, so a trailing slash or path cannot break the signed path', () => {
    expect(okxBaseUrlFromEnv({ OKX_BASE_URL: ' https://eea.okx.com/ ' })).toBe('https://eea.okx.com')
    expect(okxBaseUrlFromEnv({ OKX_BASE_URL: 'https://eea.okx.com/api/v5' })).toBe('https://eea.okx.com')
  })

  it('refuses a value that is not an https URL', () => {
    expect(() => okxBaseUrlFromEnv({ OKX_BASE_URL: 'eea.okx.com' })).toThrow('not a URL')
    expect(() => okxBaseUrlFromEnv({ OKX_BASE_URL: 'http://eea.okx.com' })).toThrow('https')
  })
})

describe('createOkx', () => {
  it('sends the call to the configured host, which is where an EEA key is valid', async () => {
    const f = okx()
    await createOkx({ fetch: f.fetch, baseUrl: 'https://eea.okx.com' }).verify(CREDS)
    expect(f.calls[0].url).toBe('https://eea.okx.com/api/v5/account/balance')
  })

  it('names the host it called in a refusal, so a wrong host is visible', async () => {
    const f = okx({ trading: { code: '50119', msg: "API key doesn't exist", data: [] } })
    const err = await createOkx({ fetch: f.fetch, baseUrl: 'https://eea.okx.com' }).verify(CREDS).catch((e: unknown) => e)
    expect((err as Error).message).toBe("okx: 50119: API key doesn't exist (eea.okx.com)")
  })

  it('signs a private call with the key, passphrase, ISO timestamp and a matching signature', async () => {
    const f = okx()
    await createOkx({ fetch: f.fetch, now: () => NOW }).verify(CREDS)
    const call = f.calls[0]
    expect(call.url).toBe('https://www.okx.com/api/v5/account/balance')
    expect(call.init.method).toBe('GET')
    const h = call.init.headers as Record<string, string>
    expect(h['OK-ACCESS-KEY']).toBe('key-123')
    expect(h['OK-ACCESS-PASSPHRASE']).toBe('pass-789')
    expect(h['OK-ACCESS-TIMESTAMP']).toBe('2026-12-01T10:00:00.000Z')
    expect(h['OK-ACCESS-SIGN']).toBe(sign('2026-12-01T10:00:00.000Z', 'GET', '/api/v5/account/balance', '', 'secret-456'))
    expect(call.init.body).toBeUndefined()
  })

  it('refuses to call OKX without a passphrase', async () => {
    const f = okx()
    const err = await createOkx({ fetch: f.fetch }).verify({ apiKey: 'k', apiSecret: 's' }).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ProviderError)
    expect((err as ProviderError).kind).toBe('rpc')
    expect(f.calls).toHaveLength(0)
  })

  it('adds the same coin from the trading, funding and savings accounts into one priced line', async () => {
    const f = okx({
      trading: ok([{ details: [{ ccy: 'BTC', eq: '0.5', eqUsd: '30000' }, { ccy: 'USDT', eq: '100', eqUsd: '100' }] }]),
      funding: ok([{ ccy: 'BTC', bal: '0.25' }, { ccy: 'ETH', bal: '2' }, { ccy: 'USD', bal: '10' }]),
      savings: ok([{ ccy: 'BTC', amt: '0.25' }, { ccy: 'OKB', amt: '4' }]),
      index: ok([...(INDEX.data as unknown[]), { instId: 'USDT-USD', idxPx: '0.9995' }]),
    })
    const lines = await createOkx({ fetch: f.fetch }).getBalances(CREDS)
    const by = Object.fromEntries(lines.map((l) => [l.symbol, [l.amount.toString(), l.priceUsd?.toString() ?? null]]))
    expect(by).toEqual({
      BTC: ['1', '60000'],
      USDT: ['100', '0.9995'],
      ETH: ['2', '1750'],
      USD: ['10', '1'],
      OKB: ['4', '50'],
    })
  })

  it('skips zero, empty and unreadable amounts', async () => {
    const f = okx({
      trading: ok([{ details: [{ ccy: 'BTC', eq: '0', eqUsd: '0' }, { ccy: 'ETH', eq: '' }, { ccy: 'OKB', eq: 'oops' }, { eq: '5' }] }]),
      funding: ok([{ ccy: 'BTC', bal: '0' }]),
    })
    expect(await createOkx({ fetch: f.fetch }).getBalances(CREDS)).toEqual([])
  })

  it('falls back to the price OKX gives the trading account when there is no USD index, else reports it unpriced', async () => {
    const f = okx({
      trading: ok([{ details: [{ ccy: 'NEWCOIN', eq: '10', eqUsd: '25' }] }]),
      funding: ok([{ ccy: 'ORPHAN', bal: '3' }]),
    })
    const lines = await createOkx({ fetch: f.fetch }).getBalances(CREDS)
    expect(lines.find((l) => l.symbol === 'NEWCOIN')?.priceUsd?.toString()).toBe('2.5')
    expect(lines.find((l) => l.symbol === 'ORPHAN')?.priceUsd).toBeNull()
  })

  it('ignores an index that is not quoted in USD', async () => {
    const f = okx({ funding: ok([{ ccy: 'BTC', bal: '1' }]), index: ok([{ instId: 'BTC-USDT', idxPx: '60010' }]) })
    const lines = await createOkx({ fetch: f.fetch }).getBalances(CREDS)
    expect(lines[0].priceUsd).toBeNull()
  })

  it('makes no price call for an account that holds only USD', async () => {
    const f = okx({ funding: ok([{ ccy: 'USD', bal: '12' }]) })
    const lines = await createOkx({ fetch: f.fetch }).getBalances(CREDS)
    expect(lines).toHaveLength(1)
    expect(f.calls.some((c) => c.url.includes('/market/'))).toBe(false)
  })

  it('reads a refusal sent with HTTP 401 as a rejected key, without leaking the secret', async () => {
    const rejecting = (async () => json({ code: '50111', msg: 'Invalid OK-ACCESS-KEY', data: [] }, 401)) as unknown as typeof fetch
    const err = await createOkx({ fetch: rejecting }).verify(CREDS).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ProviderError)
    expect((err as ProviderError).kind).toBe('rpc')
    expect((err as Error).message).toBe('okx: 50111: Invalid OK-ACCESS-KEY (www.okx.com)')
    expect((err as Error).message).not.toContain(CREDS.apiSecret)
    expect((err as Error).message).not.toContain(CREDS.passphrase)
  })

  it('treats an HTTP 200 with a non-zero code as a rejection too', async () => {
    const f = okx({ trading: { code: '50105', msg: 'Passphrase incorrect', data: [] } })
    const err = await createOkx({ fetch: f.fetch }).verify(CREDS).catch((e: unknown) => e)
    expect((err as ProviderError).kind).toBe('rpc')
    expect((err as Error).message).toBe('okx: 50105: Passphrase incorrect (www.okx.com)')
  })

  it('reports a service-side OKX error as "could not reach", not as a bad key', async () => {
    const f = okx({ trading: { code: '50001', msg: 'Service temporarily unavailable', data: [] } })
    const err = await createOkx({ fetch: f.fetch }).verify(CREDS).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ProviderError)
    expect((err as ProviderError).kind).not.toBe('rpc')
  })

  it('fails on an HTTP error with no JSON body and on a malformed answer', async () => {
    const down = (async () => new Response('Bad gateway', { status: 502 })) as unknown as typeof fetch
    const downErr = await createOkx({ fetch: down }).getBalances(CREDS).catch((e: unknown) => e)
    expect((downErr as ProviderError).kind).toBe('http')
    const odd = (async () => json({ nothing: true })) as unknown as typeof fetch
    await expect(createOkx({ fetch: odd }).getBalances(CREDS)).rejects.toBeInstanceOf(ProviderError)
    const noData = (async () => json({ code: '0', msg: '' })) as unknown as typeof fetch
    await expect(createOkx({ fetch: noData }).getBalances(CREDS)).rejects.toBeInstanceOf(ProviderError)
  })

  it('fails the whole read when one of the account views fails, instead of dropping its balances', async () => {
    const f = okx({ savings: { code: '50013', msg: 'System busy', data: [] }, funding: ok([{ ccy: 'BTC', bal: '1' }]) })
    await expect(createOkx({ fetch: f.fetch }).getBalances(CREDS)).rejects.toBeInstanceOf(ProviderError)
  })
})

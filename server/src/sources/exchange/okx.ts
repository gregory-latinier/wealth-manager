import crypto from 'crypto'
import { dec, type Decimal } from '../../lib/money'
import { DEFAULT_TIMEOUT_MS, fetchJson, type FetchLike } from '../crypto/providers/http'
import { ProviderError } from '../crypto/providers/types'
import type { Credentials, ExchangeAdapter, ExchangeBalance } from './types'

const PROVIDER = 'okx'
const BASE_URL = 'https://www.okx.com'

const TRADING_PATH = '/api/v5/account/balance'
const FUNDING_PATH = '/api/v5/asset/balances'
const SAVINGS_PATH = '/api/v5/finance/savings/balance'
const INDEX_PATH = '/api/v5/market/index-tickers?quoteCcy=USD'

// OKX answers `code: "0"` on success. These codes say "try again", not "your key is wrong", so they are not `rpc`:
// the admin page tells the owner the key was refused for `rpc` and that the exchange was unreachable otherwise.
const TRANSIENT_CODES = new Set(['50001', '50004', '50011', '50013', '50026'])

/**
 * `OKX_BASE_URL` replaces the default host. OKX ties a key to the region it was created in, and answers a key sent to the
 * wrong host with 50101 "APIKey does not match current environment": an EEA account uses `https://eea.okx.com`, a US one
 * `https://us.okx.com`. An unreadable value stops the start rather than sending signed requests somewhere unintended.
 * Exported for tests.
 */
export function okxBaseUrlFromEnv(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const raw = (env.OKX_BASE_URL ?? '').trim()
  if (!raw) return undefined
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new Error(`OKX_BASE_URL is not a URL: ${raw}`)
  }
  if (url.protocol !== 'https:') throw new Error('OKX_BASE_URL must start with https://')
  return url.origin
}

/** OKX signs `timestamp + METHOD + path(with query) + body` with HMAC-SHA256. The secret is used as typed, not base64-decoded. Exported for tests. */
export function sign(timestamp: string, method: string, path: string, body: string, apiSecret: string): string {
  return crypto.createHmac('sha256', apiSecret).update(timestamp + method + path + body).digest('base64')
}

/** `host` is named in a refusal: the same key is refused or accepted depending on the host, and the owner must see which one was called. */
function parseBody<T>(body: unknown, host: string): T[] {
  const b = body as { code?: unknown; msg?: unknown; data?: unknown } | null
  if (!b || typeof b !== 'object' || typeof b.code !== 'string') throw new ProviderError(PROVIDER, 'malformed', 'expected a JSON object with a code')
  if (b.code !== '0') {
    // Only OKX's own code and message are shown, never the request.
    const text = `${b.code}${typeof b.msg === 'string' && b.msg ? `: ${b.msg}` : ''}`.slice(0, 200) + ` (${host})`
    throw new ProviderError(PROVIDER, TRANSIENT_CODES.has(b.code) ? 'http' : 'rpc', text)
  }
  if (!Array.isArray(b.data)) throw new ProviderError(PROVIDER, 'malformed', 'no data in the answer')
  return b.data as T[]
}

/** A positive decimal, or null for an empty, zero, negative or unreadable value. */
function positive(value: unknown): Decimal | null {
  if (typeof value !== 'string' || value === '') return null
  try {
    const d = dec(value)
    return d.gt(0) ? d : null
  } catch {
    return null
  }
}

interface TradingDetail {
  ccy?: string
  eq?: string
  eqUsd?: string
}

export function createOkx(options: { fetch?: FetchLike; baseUrl?: string; timeoutMs?: number; now?: () => number } = {}): ExchangeAdapter {
  const doFetch = options.fetch ?? fetch
  const baseUrl = (options.baseUrl ?? BASE_URL).replace(/\/+$/, '')
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS

  const host = new URL(baseUrl).host

  async function publicGet<T>(path: string): Promise<T[]> {
    return parseBody<T>(await fetchJson(PROVIDER, doFetch, `${baseUrl}${path}`, { timeoutMs, readErrorBody: true }), host)
  }

  async function privateGet<T>(path: string, credentials: Credentials): Promise<T[]> {
    if (!credentials.passphrase) throw new ProviderError(PROVIDER, 'rpc', 'the passphrase is required')
    const timestamp = new Date(options.now?.() ?? Date.now()).toISOString()
    const body = await fetchJson(PROVIDER, doFetch, `${baseUrl}${path}`, {
      headers: {
        'OK-ACCESS-KEY': credentials.apiKey,
        'OK-ACCESS-SIGN': sign(timestamp, 'GET', path, '', credentials.apiSecret),
        'OK-ACCESS-TIMESTAMP': timestamp,
        'OK-ACCESS-PASSPHRASE': credentials.passphrase,
      },
      timeoutMs,
      readErrorBody: true,
    })
    return parseBody<T>(body, host)
  }

  /** Index price in USD per symbol. A symbol OKX has no USD index for is simply absent. */
  async function usdPrices(): Promise<Map<string, Decimal>> {
    const prices = new Map<string, Decimal>()
    for (const t of await publicGet<{ instId?: string; idxPx?: string }>(INDEX_PATH)) {
      const [base, quote] = (t.instId ?? '').split('-')
      const price = positive(t.idxPx)
      if (base && quote === 'USD' && price) prices.set(base, price)
    }
    return prices
  }

  return {
    id: 'okx',

    async verify(credentials) {
      await privateGet(TRADING_PATH, credentials)
    },

    async getBalances(credentials): Promise<ExchangeBalance[]> {
      // Trading account (spot, margin, derivatives equity), funding account, and Simple Earn savings.
      const [trading, funding, savings] = await Promise.all([
        privateGet<{ details?: TradingDetail[] }>(TRADING_PATH, credentials),
        privateGet<{ ccy?: string; bal?: string }>(FUNDING_PATH, credentials),
        privateGet<{ ccy?: string; amt?: string }>(SAVINGS_PATH, credentials),
      ])

      // One line per symbol: the same coin in several places adds up.
      const totals = new Map<string, Decimal>()
      const add = (ccy: string | undefined, amount: Decimal | null) => {
        if (!ccy || !amount) return
        const symbol = ccy.toUpperCase()
        totals.set(symbol, (totals.get(symbol) ?? dec(0)).plus(amount))
      }
      // OKX prices the trading account itself (`eqUsd`). It is the fallback for a coin with no USD index.
      const ownPrice = new Map<string, Decimal>()
      for (const account of trading) {
        for (const d of account.details ?? []) {
          const eq = positive(d.eq)
          add(d.ccy, eq)
          const eqUsd = positive(d.eqUsd)
          if (d.ccy && eq && eqUsd) ownPrice.set(d.ccy.toUpperCase(), eqUsd.div(eq))
        }
      }
      for (const f of funding) add(f.ccy, positive(f.bal))
      for (const s of savings) add(s.ccy, positive(s.amt))

      const needsPrice = [...totals.keys()].some((s) => s !== 'USD')
      const prices = needsPrice ? await usdPrices() : new Map<string, Decimal>()
      return [...totals].map(([symbol, amount]) => ({
        ref: symbol,
        symbol,
        amount,
        priceUsd: symbol === 'USD' ? dec(1) : (prices.get(symbol) ?? ownPrice.get(symbol) ?? null),
      }))
    },
  }
}

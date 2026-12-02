import { Alert, Box, Button, IconButton, Paper, Skeleton, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'
import ArrowDownIcon from '@mui/icons-material/ArrowDownward'
import ArrowUpIcon from '@mui/icons-material/ArrowUpward'
import RemoveIcon from '@mui/icons-material/Remove'
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOffOutlined'
import InsightsIcon from '@mui/icons-material/InsightsOutlined'
import { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import AdminNav from '../components/AdminNav'
import Allocation from '../components/Allocation'
import Breakdown from '../components/Breakdown'
import OrphanCosts from '../components/OrphanCosts'
import CategoryCards from '../components/CategoryCards'
import GroupingToggle from '../components/GroupingToggle'
import NetWorthChart from '../components/NetWorthChart'
import { ApiError } from '../lib/api'
import { fetchDashboard, type Change, type Currency, type DashboardData, type Grouping } from '../lib/dashboard'
import { srOnly, useCountUp } from '../lib/motion'
import { MASK, useAmountsHidden, useMoney } from '../lib/privacy'

/**
 * Signed change as a pill. Direction is carried by the arrow and the sign, color only reinforces it.
 * A rise is not always good news for every reader, so the colors stay on the conventional green/red pair
 * and the text says the same thing.
 */
function ChangePill({ label, change, currency }: { label: string; change: Change | null; currency: Currency }) {
  const { money, hidden } = useMoney()
  const figure = change ? (currency === 'USD' ? change.usd : change.eur) : null
  const sign = figure ? Math.sign(Number(figure.abs)) : 0
  const Icon = sign > 0 ? ArrowUpIcon : sign < 0 ? ArrowDownIcon : RemoveIcon
  const tone = sign > 0 ? 'success' : sign < 0 ? 'error' : 'text'

  // Sits inside the hero, right under the total: the change is what the owner opens the app to read.
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" component="div" sx={{ fontWeight: 600 }}>
        {label}
      </Typography>
      {figure && change ? (
        <>
          <Typography
            component="p"
            sx={{
              fontSize: { xs: 20, sm: 24 },
              lineHeight: 1.25,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              fontVariantNumeric: 'tabular-nums',
              color: tone === 'text' ? 'text.primary' : `${tone}.main`,
            }}
          >
            {sign > 0 && !hidden ? '+' : ''}
            {money(figure.abs, currency)}
          </Typography>
          <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', columnGap: 1, rowGap: 0.25, mt: 0.5 }}>
            <Box
              sx={(t) => ({
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.25,
                px: 1,
                py: 0.25,
                borderRadius: 999,
                fontVariantNumeric: 'tabular-nums',
                fontWeight: 650,
                fontSize: 13,
                ...(tone === 'text'
                  ? { bgcolor: 'action.hover', color: 'text.secondary' }
                  : { bgcolor: `color-mix(in srgb, ${(t.vars ?? t).palette[tone].main} 16%, transparent)`, color: `${tone}.main` }),
              })}
            >
              <Icon sx={{ fontSize: 14 }} aria-hidden />
              <span>{figure.pct === null ? 'n/a' : hidden ? MASK : `${sign > 0 ? '+' : ''}${figure.pct}%`}</span>
            </Box>
            <Typography variant="caption" color="text.secondary">
              since {change.since}
            </Typography>
          </Stack>
        </>
      ) : (
        <Typography variant="body2" color="text.secondary" sx={{ pt: 0.25 }}>
          Not enough history yet
        </Typography>
      )}
    </Box>
  )
}

function DashboardSkeleton() {
  return (
    <Stack spacing={3} aria-busy="true" aria-label="Loading the dashboard">
      <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 } }}>
        <Skeleton width={120} />
        <Skeleton variant="text" sx={{ fontSize: 56, maxWidth: 360 }} />
        <Skeleton variant="rounded" height={240} sx={{ mt: 3 }} />
      </Paper>
      <Skeleton variant="rounded" height={160} />
    </Stack>
  )
}

function EmptyState() {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 4, sm: 8 }, textAlign: 'center' }}>
      <Box sx={{ display: 'inline-grid', placeItems: 'center', width: 64, height: 64, borderRadius: '50%', bgcolor: 'action.selected', color: 'primary.main', mb: 2 }}>
        <InsightsIcon fontSize="large" aria-hidden />
      </Box>
      <Typography variant="h6" component="h1" gutterBottom>
        No snapshot yet
      </Typography>
      <Typography color="text.secondary" sx={{ maxWidth: 440, mx: 'auto', mb: 3 }}>
        Add an address under Crypto. The daily cron (or <code>pnpm snapshot:run</code>) then records the first snapshot and your net worth appears here.
      </Typography>
      <Button component={RouterLink} to="/admin/crypto" variant="contained">
        Add an address
      </Button>
    </Paper>
  )
}

export default function Dashboard() {
  const { money, hidden } = useMoney()
  const { toggle: toggleHidden } = useAmountsHidden()
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [currency, setCurrency] = useState<Currency>('USD')
  // One grouping for the donut and the table, so they never disagree.
  const [grouping, setGrouping] = useState<Grouping>('asset')
  // Date whose breakdown is shown. null means the latest snapshot.
  const [date, setDate] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  // Bumped after a cost is saved, to read the dashboard again.
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchDashboard(date ?? undefined)
      .then((d) => {
        if (cancelled) return
        setData(d)
        setError(null)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : 'Could not load the dashboard.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [date, reload])

  const latest = data?.latest ?? null
  // The headline total counts up on load and glides when the currency changes.
  const totalShown = useCountUp(latest ? Number(currency === 'USD' ? latest.totalUsd : latest.totalEur) : 0)
  const shownDate = data?.breakdown?.date ?? null
  const isLatest = !latest || shownDate === latest.date

  return (
    <AdminNav>
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => {
                // Clearing the error brings the skeleton back while the new request runs.
                setError(null)
                setReload((n) => n + 1)
              }}
            >
              Try again
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {!data && !error && <DashboardSkeleton />}

      {data && !latest && <EmptyState />}

      {/* While a new date loads, the previous render stays in place at reduced opacity. */}
      {data && latest && (
        <Stack spacing={3} sx={{ opacity: loading ? 0.6 : 1, transition: 'opacity 150ms' }} aria-busy={loading}>
          {/* One notice instead of up to two stacked banners, so the hero stays near the top of a phone screen. */}
          {(latest.status === 'partial' || latest.rateStale) && (
            <Alert severity={latest.status === 'partial' ? 'warning' : 'info'}>
              {latest.status === 'partial' && (
                <>Today&rsquo;s snapshot is partial: some holdings could not be read and show their last known value (marked stale below).</>
              )}
              {latest.status === 'partial' && latest.rateStale && ' '}
              {latest.rateStale && <>The USD/EUR rate could not be refreshed, so the last known rate was used.</>}
            </Alert>
          )}

          <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
              <Box>
                <Typography variant="overline" color="text.secondary" component="h1">
                  Total portfolio value
                </Typography>
                <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                  <Typography
                    component="p"
                    sx={{ fontSize: { xs: 40, sm: 56 }, lineHeight: 1.1, fontWeight: 700, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}
                  >
                    {/* A screen reader gets the real figure, never the counting digits. */}
                    <Box component="span" sx={srOnly}>
                      {money(currency === 'USD' ? latest.totalUsd : latest.totalEur, currency)}
                    </Box>
                    <span aria-hidden>{money(String(totalShown), currency)}</span>
                  </Typography>
                  <Tooltip title={hidden ? 'Show amounts' : 'Hide amounts'}>
                    <IconButton onClick={toggleHidden} aria-label={hidden ? 'Show amounts' : 'Hide amounts'} sx={{ color: 'text.secondary' }}>
                      {hidden ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                  </Tooltip>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {isLatest ? 'As of' : 'Latest snapshot:'} {latest.date} (UTC)
                </Typography>
              </Box>
              <ToggleButtonGroup size="small" exclusive value={currency} onChange={(_, v: Currency | null) => v && setCurrency(v)} aria-label="Currency">
                <ToggleButton value="USD">USD</ToggleButton>
                <ToggleButton value="EUR">EUR</ToggleButton>
              </ToggleButtonGroup>
            </Stack>

            {/* What changed sits right under the total, in the same card: it is the reason to open the app. */}
            <Box
              role="group"
              aria-label="Change in net worth"
              sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: { xs: 2, sm: 4 }, mt: 2.5, pt: 2, borderTop: 1, borderColor: 'divider', maxWidth: { sm: 520 } }}
            >
              <ChangePill label="1 day" change={data.change.day} currency={currency} />
              <ChangePill label="7 days" change={data.change.week} currency={currency} />
            </Box>

            <Box sx={{ mt: { xs: 3, sm: 4 } }}>
              <NetWorthChart series={data.series} currency={currency} selectedDate={shownDate} onSelectDate={(d) => setDate(d === latest.date ? null : d)} />
              {data.series.length >= 2 && (
                <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
                  Tap or click a day on the chart to see its holdings.
                  {data.series.some((s) => s.status === 'partial') && ' An amber ring marks a partial day, where some values were carried forward.'}
                </Typography>
              )}
            </Box>
          </Paper>

          {/* The hero always shows the latest snapshot. Once a past day is picked, say so where the page changes scope. */}
          {!isLatest && shownDate && (
            <Alert
              severity="info"
              role="status"
              action={
                <Button color="inherit" size="small" onClick={() => setDate(null)}>
                  Back to latest
                </Button>
              }
            >
              Showing {shownDate}. The cards, allocation and holdings below are from that day. The total and the changes above are from the latest snapshot, {latest.date}.
            </Alert>
          )}

          {data.breakdown && <CategoryCards lines={data.breakdown.lines} currency={currency} />}

          <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 3 } }}>
            {data.breakdown && <Allocation lines={data.breakdown.lines} currency={currency} grouping={grouping} onGroupingChange={setGrouping} />}
          </Paper>

          <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1, px: { xs: 0.5, sm: 0 } }}>
              <Typography variant="subtitle1" component="h2">
                Holdings on {shownDate}
              </Typography>
              {/* On phones the toggle above the donut is the only one: both read the same state, and two rows of four buttons do not fit. */}
              <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
                <GroupingToggle value={grouping} onChange={setGrouping} />
              </Box>
            </Stack>
            {data.breakdown && <Breakdown lines={data.breakdown.lines} currency={currency} grouping={grouping} onCostChange={() => setReload((n) => n + 1)} />}
            <OrphanCosts costs={data.orphanCosts} onRemoved={() => setReload((n) => n + 1)} />
          </Paper>
        </Stack>
      )}
    </AdminNav>
  )
}

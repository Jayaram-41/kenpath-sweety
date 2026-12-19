import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError, api } from '../api/client.js'
import { Card } from '../components/Card.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { Field } from '../components/Field.jsx'
import { RangeSwitch } from '../components/RangeSwitch.jsx'
import { StatCard } from '../components/StatCard.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { formatDisplay, todayISO } from '../lib/dates.js'
import { slotLabel } from '../lib/slots.js'

function captionFor(report) {
  const from = formatDisplay(report.from)
  const to = formatDisplay(report.to)
  if (report.from === report.to) {
    return from
  }
  return `${from} - ${to}`
}

function formatAverage(average) {
  if (average === null || average === undefined) {
    return null
  }
  return Number(average).toFixed(1)
}

export function ReportsPage() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [range, setRange] = useState('daily')
  const [date, setDate] = useState(todayISO)
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const onUnauthorized = useCallback(async () => {
    try {
      await signOut()
    } catch {
      // Cookie is already invalid.
    }
    navigate('/login')
  }, [navigate, signOut])

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    api
      .get(`/api/reports?range=${encodeURIComponent(range)}&date=${encodeURIComponent(date)}`)
      .then((data) => {
        if (cancelled) {
          return
        }
        setReport(data)
        setError('')
      })
      .catch(async (err) => {
        if (cancelled) {
          return
        }
        if (err instanceof ApiError && err.status === 401) {
          await onUnauthorized()
          return
        }
        setError(err instanceof ApiError ? err.message : 'Something went wrong.')
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [range, date, onUnauthorized])

  const empty = report && report.count === 0
  const showDate = range !== 'monthly'

  return (
    <div className="reports-page">
      <RangeSwitch value={range} onChange={setRange} />

      {showDate ? (
        <div className="date-row">
          <Field label="Date">
            <input
              type="date"
              value={date}
              max={todayISO()}
              onChange={(event) => {
                if (event.target.value) {
                  setDate(event.target.value)
                }
              }}
            />
          </Field>
        </div>
      ) : null}

      {report ? <p className="range-caption">{captionFor(report)}</p> : null}

      {error ? (
        <div className="form-banner" role="alert">
          {error}
        </div>
      ) : null}

      <div className={loading && report ? 'is-dimmed' : undefined}>
        {empty ? (
          <EmptyState title="No readings in this range." message="Try another date or range." />
        ) : report ? (
          <div className="reports-body">
            <div className="stat-grid">
              <StatCard label="Highest" value={report.highest} unit="mg/dl" />
              <StatCard label="Lowest" value={report.lowest} unit="mg/dl" />
              <StatCard label="Average" value={formatAverage(report.average)} unit="mg/dl" />
              <StatCard label="Readings" value={report.count} />
            </div>

            {range === 'daily' && report.readings?.length ? (
              <Card>
                <h2>Readings</h2>
                <div className="reading-list">
                  {report.readings.map((reading) => (
                    <div key={reading.id} className="reading-row">
                      <div className="reading-row-main">
                        <span className="reading-row-slot">{slotLabel(reading.slot)}</span>
                        <span className="num reading-row-value">{reading.value}</span>
                        <span className="unit">mg/dl</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}

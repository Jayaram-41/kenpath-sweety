import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError, api } from '../api/client.js'
import { Card } from '../components/Card.jsx'
import { EmptyState } from '../components/EmptyState.jsx'
import { Field } from '../components/Field.jsx'
import { ReadingForm } from '../components/ReadingForm.jsx'
import { ReadingRow } from '../components/ReadingRow.jsx'
import { SlotSummary } from '../components/SlotSummary.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { todayISO } from '../lib/dates.js'

export function TodayPage() {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [date, setDate] = useState(todayISO)
  const [readings, setReadings] = useState([])
  const [loading, setLoading] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [dateError, setDateError] = useState('')
  const [loadError, setLoadError] = useState('')

  const onUnauthorized = useCallback(async () => {
    try {
      await signOut()
    } catch {
      // Cookie is already invalid.
    }
    navigate('/login')
  }, [navigate, signOut])

  const load = useCallback(async () => {
    const data = await api.get(`/api/readings?date=${encodeURIComponent(date)}`)
    setReadings(data.readings)
    setLoadError('')
    setLoaded(true)
    return data.readings
  }, [date])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setDateError('')

    load()
      .catch(async (error) => {
        if (cancelled) {
          return
        }
        if (error instanceof ApiError && error.status === 401) {
          await onUnauthorized()
          return
        }
        setLoadError(error instanceof ApiError ? error.message : 'Something went wrong.')
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [date, load, onUnauthorized])

  async function onSaved() {
    return load()
  }

  return (
    <div className="today-page">
      <div className="date-row">
        <Field label="Date" error={dateError}>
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

      {loadError ? (
        <div className="form-banner" role="alert">
          {loadError}
        </div>
      ) : null}

      <div className={loading && loaded ? 'is-dimmed' : undefined}>
        <div className="today-stack">
          <Card>
            <h2>Add a reading</h2>
            <ReadingForm
              date={date}
              readings={readings}
              onDateError={setDateError}
              onSaved={onSaved}
              onUnauthorized={onUnauthorized}
            />
          </Card>

          <SlotSummary readings={readings} />

          <Card>
            <h2>Readings for this date</h2>
            {loaded && readings.length === 0 ? (
              <EmptyState
                title="No readings for this date yet."
                message="Add your first reading above."
              />
            ) : (
              <div className="reading-list">
                {readings.map((reading) => (
                  <ReadingRow
                    key={reading.id}
                    reading={reading}
                    onChanged={load}
                    onUnauthorized={onUnauthorized}
                  />
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}

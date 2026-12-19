import { useEffect, useId, useState } from 'react'
import { ApiError, api } from '../api/client.js'
import { todayISO } from '../lib/dates.js'
import { SLOTS } from '../lib/slots.js'
import { Button } from './Button.jsx'
import { Field } from './Field.jsx'

export function firstFreeSlot(readings) {
  const taken = new Set(readings.map((reading) => reading.slot))
  const free = SLOTS.find((slot) => !taken.has(slot.key))
  return free ? free.key : SLOTS[0].key
}

export function clientValueError(value) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return 'Please enter a glucose value.'
  }
  const numeric = Number(value)
  if (!Number.isInteger(numeric) || numeric < 40 || numeric > 600) {
    return 'Value must be between 40 and 600 mg/dl.'
  }
  return null
}

export function ReadingForm({ date, readings, onDateError, onSaved, onUnauthorized }) {
  const valueId = useId()
  const valueErrorId = `${valueId}-error`
  const [slot, setSlot] = useState(() => firstFreeSlot(readings))
  const [value, setValue] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setSlot(firstFreeSlot(readings))
  }, [readings])

  useEffect(() => {
    if (!saved) {
      return undefined
    }
    const timer = setTimeout(() => setSaved(false), 3000)
    return () => clearTimeout(timer)
  }, [saved])

  async function onSubmit(event) {
    event.preventDefault()
    if (busy) {
      return
    }

    setFieldErrors({})
    setFormError('')
    onDateError('')
    setSaved(false)

    if (date > todayISO()) {
      onDateError('Date cannot be in the future.')
      return
    }

    const valueError = clientValueError(value)
    if (valueError) {
      setFieldErrors({ value: valueError })
      return
    }

    setBusy(true)
    try {
      await api.post('/api/readings', { date, slot, value: Number(value) })
      const nextReadings = await onSaved()
      setValue('')
      setSlot(firstFreeSlot(nextReadings ?? []))
      setSaved(true)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await onUnauthorized()
        return
      }
      const field = error instanceof ApiError ? error.field : 'form'
      const message = error instanceof ApiError ? error.message : 'Something went wrong.'
      if (field === 'date') {
        onDateError(message)
      } else if (field === 'value' || field === 'slot') {
        setFieldErrors({ [field]: message })
      } else {
        setFormError(message)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="reading-form" onSubmit={onSubmit}>
      {formError ? (
        <div className="form-banner" role="alert">
          {formError}
        </div>
      ) : null}

      <div className="reading-form-row">
        <Field label="Slot" error={fieldErrors.slot}>
          <select value={slot} onChange={(event) => setSlot(event.target.value)}>
            {SLOTS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>

        <div className="field">
          <label htmlFor={valueId}>Value</label>
          <div className="value-with-unit">
            <input
              id={valueId}
              type="number"
              inputMode="numeric"
              min={40}
              max={600}
              step={1}
              value={value}
              aria-invalid={fieldErrors.value ? true : undefined}
              aria-describedby={fieldErrors.value ? valueErrorId : undefined}
              onChange={(event) => setValue(event.target.value)}
            />
            <span className="unit">mg/dl</span>
          </div>
          {fieldErrors.value ? (
            <p id={valueErrorId} className="field-error" role="alert">
              {fieldErrors.value}
            </p>
          ) : null}
        </div>

        <div className="reading-form-actions">
          <Button type="submit" variant="primary" busy={busy}>
            Add reading
          </Button>
        </div>
      </div>
      {saved ? <p className="form-success">Reading saved.</p> : null}
    </form>
  )
}

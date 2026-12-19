import { useEffect, useId, useState } from 'react'
import { ApiError, api } from '../api/client.js'
import { SLOTS, slotLabel } from '../lib/slots.js'
import { Button } from './Button.jsx'
import { Field } from './Field.jsx'
import { clientValueError } from './ReadingForm.jsx'

export function ReadingRow({ reading, onChanged, onUnauthorized }) {
  const valueId = useId()
  const valueErrorId = `${valueId}-error`
  const [editing, setEditing] = useState(false)
  const [slot, setSlot] = useState(reading.slot)
  const [value, setValue] = useState(String(reading.value))
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!confirming) {
      return undefined
    }
    const timer = setTimeout(() => setConfirming(false), 4000)
    return () => clearTimeout(timer)
  }, [confirming])

  function startEdit() {
    setSlot(reading.slot)
    setValue(String(reading.value))
    setFieldErrors({})
    setFormError('')
    setEditing(true)
    setConfirming(false)
  }

  function cancelEdit() {
    setEditing(false)
    setFieldErrors({})
    setFormError('')
    setSlot(reading.slot)
    setValue(String(reading.value))
  }

  async function saveEdit(event) {
    event.preventDefault()
    if (busy) {
      return
    }

    setFieldErrors({})
    setFormError('')

    const valueError = clientValueError(value)
    if (valueError) {
      setFieldErrors({ value: valueError })
      return
    }

    const numeric = Number(value)
    const body = {}
    if (slot !== reading.slot) {
      body.slot = slot
    }
    if (numeric !== reading.value) {
      body.value = numeric
    }

    if (Object.keys(body).length === 0) {
      setEditing(false)
      return
    }

    setBusy(true)
    try {
      await api.put(`/api/readings/${reading.id}`, body)
      await onChanged()
      setEditing(false)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await onUnauthorized()
        return
      }
      const field = error instanceof ApiError ? error.field : 'form'
      const message = error instanceof ApiError ? error.message : 'Something went wrong.'
      if (field === 'value' || field === 'slot') {
        setFieldErrors({ [field]: message })
      } else {
        setFormError(message)
      }
    } finally {
      setBusy(false)
    }
  }

  async function onDelete() {
    if (!confirming) {
      setConfirming(true)
      return
    }
    if (deleting) {
      return
    }
    setDeleting(true)
    try {
      await api.delete(`/api/readings/${reading.id}`)
      await onChanged()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await onUnauthorized()
        return
      }
      setConfirming(false)
      setFormError(error instanceof ApiError ? error.message : 'Something went wrong.')
    } finally {
      setDeleting(false)
    }
  }

  if (editing) {
    return (
      <form className="reading-row is-editing" onSubmit={saveEdit}>
        {formError ? (
          <div className="form-banner" role="alert">
            {formError}
          </div>
        ) : null}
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
        <div className="reading-row-actions">
          <Button type="submit" variant="secondary" busy={busy}>
            Save
          </Button>
          <Button type="button" variant="ghost" onClick={cancelEdit} disabled={busy}>
            Cancel
          </Button>
        </div>
      </form>
    )
  }

  return (
    <div className="reading-row">
      {formError ? (
        <div className="form-banner" role="alert">
          {formError}
        </div>
      ) : null}
      <div className="reading-row-main">
        <span className="reading-row-slot">{slotLabel(reading.slot)}</span>
        <span className="num reading-row-value">{reading.value}</span>
        <span className="unit">mg/dl</span>
      </div>
      <div className="reading-row-actions">
        <Button type="button" variant="ghost" onClick={startEdit}>
          Edit
        </Button>
        <Button type="button" variant="ghost" busy={deleting} onClick={onDelete}>
          {confirming ? 'Confirm delete' : 'Delete'}
        </Button>
      </div>
    </div>
  )
}

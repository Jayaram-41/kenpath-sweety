import { SLOTS } from '../lib/slots.js'

const SHORT_LABELS = {
  morning: 'Morning',
  after_breakfast: 'Breakfast',
  after_lunch: 'Lunch',
  after_dinner: 'Dinner',
}

export function SlotSummary({ readings }) {
  const bySlot = new Map(readings.map((reading) => [reading.slot, reading.value]))

  return (
    <div className="slot-summary">
      {SLOTS.map((slot) => {
        const value = bySlot.get(slot.key)
        return (
          <div key={slot.key} className="slot-block">
            <span className="slot-block-label">{SHORT_LABELS[slot.key]}</span>
            {value === undefined ? (
              <span className="slot-block-empty">–</span>
            ) : (
              <span className="num slot-block-value">{value}</span>
            )}
          </div>
        )
      })}
    </div>
  )
}

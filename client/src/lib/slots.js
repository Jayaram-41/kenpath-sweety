export const SLOTS = [
  { key: 'morning', label: 'Morning (fasting)' },
  { key: 'after_breakfast', label: 'After breakfast' },
  { key: 'after_lunch', label: 'After lunch' },
  { key: 'after_dinner', label: 'After dinner' },
]

export function slotLabel(key) {
  const slot = SLOTS.find((item) => item.key === key)
  return slot ? slot.label : key
}

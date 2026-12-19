export const SLOTS = [
  { key: 'morning', label: 'Morning (fasting)' },
  { key: 'after_breakfast', label: 'After breakfast' },
  { key: 'after_lunch', label: 'After lunch' },
  { key: 'after_dinner', label: 'After dinner' },
];

export const MIN_VALUE = 40;
export const MAX_VALUE = 600;
export const MAX_PER_DAY = 4;

export const MESSAGES = {
  valueRequired: 'Please enter a glucose value.',
  valueRange: 'Value must be between 40 and 600 mg/dl.',
  futureDate: 'Date cannot be in the future.',
  badDate: 'Please choose a valid date.',
  badSlot: 'Please choose a time slot.',
  perDay: 'You can add only 4 readings per day.',
  duplicate(slotLabel) {
    const article = /^[aeiou]/i.test(slotLabel) ? 'an' : 'a';
    return 'You already have ' + article + ' ' + slotLabel + ' reading for this date.';
  },
};

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function slotLabel(key) {
  const slot = SLOTS.find((item) => item.key === key);
  return slot ? slot.label : key;
}

export function todayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidIsoDate(date) {
  if (typeof date !== 'string') {
    return false;
  }

  const match = date.match(ISO_DATE);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const candidate = new Date(year, month - 1, day);

  return (
    candidate.getFullYear() === year &&
    candidate.getMonth() === month - 1 &&
    candidate.getDate() === day
  );
}

export function validateReading({ date, slot, value }) {
  if (!isValidIsoDate(date)) {
    return { field: 'date', message: MESSAGES.badDate };
  }

  if (date > todayISO()) {
    return { field: 'date', message: MESSAGES.futureDate };
  }

  if (!SLOTS.some((item) => item.key === slot)) {
    return { field: 'slot', message: MESSAGES.badSlot };
  }

  if (value === undefined || value === null || (typeof value === 'string' && value.trim() === '')) {
    return { field: 'value', message: MESSAGES.valueRequired };
  }

  const numeric = Number(value);
  if (!Number.isInteger(numeric) || numeric < MIN_VALUE || numeric > MAX_VALUE) {
    return { field: 'value', message: MESSAGES.valueRange };
  }

  return null;
}

const OPTIONS = [
  { value: 'daily', label: 'Daily' },
  { value: 'mtd', label: 'Month to date' },
  { value: 'monthly', label: 'Previous month' },
]

export function RangeSwitch({ value, onChange }) {
  return (
    <div className="range-switch" role="group" aria-label="Report range">
      {OPTIONS.map((option) => {
        const pressed = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            className={pressed ? 'range-switch-btn is-active' : 'range-switch-btn'}
            aria-pressed={pressed}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

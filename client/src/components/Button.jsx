export function Button({
  variant = 'primary',
  busy = false,
  type = 'button',
  disabled,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`btn btn-${variant}`}
      disabled={disabled || busy}
      {...props}
    >
      {busy ? `${children}...` : children}
    </button>
  )
}

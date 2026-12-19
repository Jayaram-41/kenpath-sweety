export function StatCard({ label, value, unit }) {
  const empty = value === null || value === undefined

  return (
    <div className="stat-card">
      <p className="stat-card-label">{label}</p>
      <p className="stat-card-figure">
        {empty ? (
          <span className="stat-card-empty">–</span>
        ) : (
          <>
            <span className="num">{value}</span>
            {unit ? <span className="stat-card-unit">{unit}</span> : null}
          </>
        )}
      </p>
    </div>
  )
}

export default function SummaryBar({ summary, loading, error }) {
  if (loading) {
    return (
      <div className="panel">
        <h2>Today's Summary</h2>
        <div className="loading-state">Loading summary…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel">
        <h2>Today's Summary</h2>
        <div className="banner-error">{error}</div>
      </div>
    );
  }

  if (!summary) return null;

  const pct = Math.min(100, Math.round((summary.total_calories / summary.goal_kcal) * 100));
  const isOver = summary.total_calories > summary.goal_kcal;

  return (
    <div className="panel">
      <h2>Summary — {summary.date}</h2>
      <div className="progress-track">
        <div
          className={`progress-fill${isOver ? " over" : ""}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="progress-label">
        {summary.total_calories} / {summary.goal_kcal} kcal
        {isOver ? " (over goal)" : ` (${summary.remaining_kcal} kcal remaining)`}
      </div>

      <div className="summary-stats">
        <div className="stat">
          <span className="stat-value">{summary.meal_count}</span>
          <span className="stat-label">Meals</span>
        </div>
        <div className="stat">
          <span className="stat-value">{summary.macros.protein_g}g</span>
          <span className="stat-label">Protein</span>
        </div>
        <div className="stat">
          <span className="stat-value">{summary.macros.carbs_g}g</span>
          <span className="stat-label">Carbs</span>
        </div>
        <div className="stat">
          <span className="stat-value">{summary.macros.fat_g}g</span>
          <span className="stat-label">Fat</span>
        </div>
        <div className="stat">
          <span className="stat-value">{summary.top_tags.join(", ") || "—"}</span>
          <span className="stat-label">Top tags</span>
        </div>
      </div>
    </div>
  );
}

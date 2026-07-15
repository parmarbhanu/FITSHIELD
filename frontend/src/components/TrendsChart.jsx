export default function TrendsChart({
  trends,
  loading,
  error,
  selectedDate,
  onSelectDay,
  goalKcal,
}) {
  if (loading) {
    return (
      <div className="panel">
        <h2>Trends</h2>
        <div className="loading-state">Loading trends…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel">
        <h2>Trends</h2>
        <div className="banner-error">{error}</div>
      </div>
    );
  }

  if (!trends) return null;

  const maxCalories = Math.max(...trends.series.map((d) => d.calories), 1);

  return (
    <div className="panel">
      <h2>Trends — last {trends.days} days</h2>
      <div className="trends-chart">
        {trends.series.map((day) => {
          const heightPct = Math.max(2, Math.round((day.calories / maxCalories) * 100));
          const overGoal = goalKcal != null && day.calories > goalKcal;
          const isSelected = selectedDate === day.date;
          const label = new Date(`${day.date}T00:00:00Z`).toLocaleDateString(undefined, {
            weekday: "short",
            day: "numeric",
          });
          return (
            <button
              type="button"
              key={day.date}
              className={`trend-bar-wrap${isSelected ? " selected" : ""}`}
              onClick={() => onSelectDay(day.date)}
              title={`${day.date}: ${day.calories} kcal, ${day.meal_count} meals`}
            >
              <div
                className={`trend-bar${overGoal ? " over-goal" : ""}`}
                style={{ height: `${heightPct}%` }}
              />
              <span className="trend-label">{label}</span>
            </button>
          );
        })}
      </div>
      <div className="trends-summary">
        <span>Avg: {trends.avg_daily_kcal} kcal/day</span>
        <span>
          Best day: {trends.best_day.date} ({trends.best_day.calories} kcal)
        </span>
        <span>Days over goal: {trends.days_over_goal}</span>
      </div>
    </div>
  );
}

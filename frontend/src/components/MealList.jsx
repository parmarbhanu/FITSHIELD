import MealItem from "./MealItem";

export default function MealList({
  meals,
  loading,
  error,
  count,
  page,
  hasNext,
  onPageChange,
  onDelete,
  deletingId,
}) {
  if (loading) {
    return <div className="loading-state">Loading meals…</div>;
  }

  if (error) {
    return <div className="banner-error">{error}</div>;
  }

  if (meals.length === 0) {
    return <div className="empty-state">No meals match these filters.</div>;
  }

  return (
    <div>
      <ul className="meal-list">
        {meals.map((meal) => (
          <MealItem
            key={meal.id}
            meal={meal}
            onDelete={onDelete}
            deleting={deletingId === meal.id}
          />
        ))}
      </ul>
      <div className="pagination">
        <span>{count} total</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className="secondary"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            className="secondary"
            disabled={!hasNext}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

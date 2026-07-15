export default function MealItem({ meal, onDelete, deleting }) {
  const eatenAt = new Date(meal.eaten_at);

  return (
    <li className="meal-item">
      <div className="meal-main">
        <div className="meal-name">{meal.name}</div>
        <div className="meal-meta">
          {meal.calories} kcal · P{meal.protein_g} C{meal.carbs_g} F{meal.fat_g} ·{" "}
          {eatenAt.toLocaleString()}
        </div>
        <div className="meal-tags">
          {meal.tags.map((tag) => (
            <span className="tag-pill" key={tag}>
              {tag}
            </span>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="danger"
        onClick={() => onDelete(meal.id)}
        disabled={deleting}
      >
        {deleting ? "Deleting…" : "Delete"}
      </button>
    </li>
  );
}

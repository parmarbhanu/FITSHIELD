import { ALLOWED_TAGS } from "../constants";

export default function FilterBar({ filters, onChange }) {
  return (
    <div className="filter-bar">
      <div className="field">
        <label htmlFor="filter-date">Date</label>
        <input
          id="filter-date"
          type="date"
          value={filters.date}
          onChange={(e) => onChange({ ...filters, date: e.target.value, page: 1 })}
        />
      </div>
      <div className="field">
        <label htmlFor="filter-tag">Tag</label>
        <select
          id="filter-tag"
          value={filters.tag}
          onChange={(e) => onChange({ ...filters, tag: e.target.value, page: 1 })}
        >
          <option value="">All tags</option>
          {ALLOWED_TAGS.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>
      </div>
      <div className="field" style={{ flex: 2 }}>
        <label htmlFor="filter-search">Search</label>
        <input
          id="filter-search"
          type="text"
          placeholder="Search by name…"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value, page: 1 })}
        />
      </div>
      {(filters.date || filters.tag || filters.search) && (
        <button
          type="button"
          className="secondary"
          onClick={() => onChange({ date: "", tag: "", search: "", page: 1 })}
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

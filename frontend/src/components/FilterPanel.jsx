export default function FilterPanel({ filters, categories, onChange, onReset }) {
  return (
    <div className="filter-panel">
      <label>
        <span>Type</span>
        <select
          value={filters.type}
          onChange={(event) => onChange('type', event.target.value)}
        >
          <option value="">All reports</option>
          <option value="lost">Lost</option>
          <option value="found">Found</option>
        </select>
      </label>
      <label>
        <span>Category</span>
        <select
          value={filters.category}
          onChange={(event) => onChange('category', event.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Location</span>
        <input
          value={filters.location}
          onChange={(event) => onChange('location', event.target.value)}
          placeholder="Any location"
        />
      </label>
      <button className="text-button filter-reset" type="button" onClick={onReset}>
        Clear filters
      </button>
    </div>
  )
}

import { useState } from "react";
import { ALLOWED_TAGS } from "../constants";
import { ApiError } from "../api";

const emptyForm = {
  name: "",
  calories: "",
  protein_g: "",
  carbs_g: "",
  fat_g: "",
  tags: [],
  eaten_at: "",
};

function toIsoUtc(localDateTimeValue) {
  // <input type="datetime-local"> gives "YYYY-MM-DDTHH:mm" in local time.
  const d = new Date(localDateTimeValue);
  return d.toISOString();
}

function validate(form) {
  const errors = {};
  const name = form.name.trim();
  if (!name) errors.name = "Name is required.";
  else if (name.length > 100) errors.name = "Must be 100 characters or fewer.";

  const calories = Number(form.calories);
  if (form.calories === "" || Number.isNaN(calories)) {
    errors.calories = "Calories is required.";
  } else if (calories < 1 || calories > 5000) {
    errors.calories = "Must be between 1 and 5000.";
  }

  ["protein_g", "carbs_g", "fat_g"].forEach((field) => {
    const val = Number(form[field]);
    if (form[field] === "" || Number.isNaN(val) || val < 0) {
      errors[field] = "Must be a non-negative number.";
    }
  });

  if (form.tags.length === 0) {
    errors.tags = "Select at least one tag.";
  }

  if (!form.eaten_at) {
    errors.eaten_at = "Date/time eaten is required.";
  } else if (new Date(form.eaten_at) > new Date()) {
    errors.eaten_at = "Cannot be in the future.";
  }

  return errors;
}

export default function AddMealForm({ onCreated }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);

  const setField = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const toggleTag = (tag) => {
    setForm((f) => ({
      ...f,
      tags: f.tags.includes(tag) ? f.tags.filter((t) => t !== tag) : [...f.tags, tag],
    }));
    setErrors((e) => ({ ...e, tags: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validate(form);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    setServerError(null);
    try {
      await onCreated({
        name: form.name.trim(),
        calories: Number(form.calories),
        protein_g: Number(form.protein_g),
        carbs_g: Number(form.carbs_g),
        fat_g: Number(form.fat_g),
        tags: form.tags,
        eaten_at: toIsoUtc(form.eaten_at),
      });
      setForm(emptyForm);
    } catch (err) {
      if (err instanceof ApiError && err.body && typeof err.body === "object") {
        if (err.status === 409) {
          setServerError(err.body.detail || "Duplicate meal.");
        } else {
          setErrors((e) => ({ ...e, ...err.body }));
        }
      } else {
        setServerError("Could not save meal. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fieldError = (field) => {
    const val = errors[field];
    if (!val) return null;
    return Array.isArray(val) ? val.join(" ") : val;
  };

  return (
    <form className="panel" onSubmit={handleSubmit} noValidate>
      <h2>Log a meal</h2>
      {serverError && <div className="banner-error">{serverError}</div>}

      <div className="form-row">
        <div className="field" style={{ flex: 2 }}>
          <label htmlFor="name">Name</label>
          <input
            id="name"
            type="text"
            value={form.name}
            maxLength={100}
            onChange={(e) => setField("name", e.target.value)}
            disabled={submitting}
          />
          {fieldError("name") && <span className="field-error">{fieldError("name")}</span>}
        </div>
        <div className="field">
          <label htmlFor="calories">Calories</label>
          <input
            id="calories"
            type="number"
            min={1}
            max={5000}
            value={form.calories}
            onChange={(e) => setField("calories", e.target.value)}
            disabled={submitting}
          />
          {fieldError("calories") && (
            <span className="field-error">{fieldError("calories")}</span>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="protein_g">Protein (g)</label>
          <input
            id="protein_g"
            type="number"
            min={0}
            value={form.protein_g}
            onChange={(e) => setField("protein_g", e.target.value)}
            disabled={submitting}
          />
          {fieldError("protein_g") && (
            <span className="field-error">{fieldError("protein_g")}</span>
          )}
        </div>
        <div className="field">
          <label htmlFor="carbs_g">Carbs (g)</label>
          <input
            id="carbs_g"
            type="number"
            min={0}
            value={form.carbs_g}
            onChange={(e) => setField("carbs_g", e.target.value)}
            disabled={submitting}
          />
          {fieldError("carbs_g") && <span className="field-error">{fieldError("carbs_g")}</span>}
        </div>
        <div className="field">
          <label htmlFor="fat_g">Fat (g)</label>
          <input
            id="fat_g"
            type="number"
            min={0}
            value={form.fat_g}
            onChange={(e) => setField("fat_g", e.target.value)}
            disabled={submitting}
          />
          {fieldError("fat_g") && <span className="field-error">{fieldError("fat_g")}</span>}
        </div>
        <div className="field">
          <label htmlFor="eaten_at">Eaten at</label>
          <input
            id="eaten_at"
            type="datetime-local"
            value={form.eaten_at}
            onChange={(e) => setField("eaten_at", e.target.value)}
            disabled={submitting}
          />
          {fieldError("eaten_at") && (
            <span className="field-error">{fieldError("eaten_at")}</span>
          )}
        </div>
      </div>

      <div className="field">
        <label>Tags</label>
        <div className="tag-checkboxes">
          {ALLOWED_TAGS.map((tag) => (
            <label className="tag-checkbox" key={tag}>
              <input
                type="checkbox"
                checked={form.tags.includes(tag)}
                onChange={() => toggleTag(tag)}
                disabled={submitting}
              />
              {tag}
            </label>
          ))}
        </div>
        {fieldError("tags") && <span className="field-error">{fieldError("tags")}</span>}
      </div>

      <button type="submit" disabled={submitting}>
        {submitting ? "Saving…" : "Add meal"}
      </button>
    </form>
  );
}

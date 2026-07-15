import { useCallback, useEffect, useState } from "react";
import { listMeals, createMeal, deleteMeal, getSummary, getTrends } from "./api";
import AddMealForm from "./components/AddMealForm";
import FilterBar from "./components/FilterBar";
import MealList from "./components/MealList";
import SummaryBar from "./components/SummaryBar";
import TrendsChart from "./components/TrendsChart";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function errorMessage(err, fallback) {
  if (typeof err.body === "string" && err.body) return err.body;
  if (err.body?.detail) return err.body.detail;
  return fallback;
}

export default function App() {
  const [filters, setFilters] = useState({ date: "", tag: "", search: "", page: 1 });

  const [meals, setMeals] = useState([]);
  const [mealsCount, setMealsCount] = useState(0);
  const [mealsNext, setMealsNext] = useState(null);
  const [mealsLoading, setMealsLoading] = useState(true);
  const [mealsError, setMealsError] = useState(null);

  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState(null);

  const [trends, setTrends] = useState(null);
  const [trendsLoading, setTrendsLoading] = useState(true);
  const [trendsError, setTrendsError] = useState(null);

  const [deletingId, setDeletingId] = useState(null);

  const effectiveDate = filters.date || todayIso();

  const refreshMeals = useCallback(async (currentFilters) => {
    setMealsLoading(true);
    setMealsError(null);
    try {
      const data = await listMeals(currentFilters);
      setMeals(data.results);
      setMealsCount(data.count);
      setMealsNext(data.next);
    } catch (err) {
      setMealsError(errorMessage(err, "Could not load meals."));
    } finally {
      setMealsLoading(false);
    }
  }, []);

  const refreshSummary = useCallback(async (date) => {
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const data = await getSummary(date);
      setSummary(data);
    } catch (err) {
      setSummaryError(errorMessage(err, "Could not load summary."));
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const refreshTrends = useCallback(async () => {
    setTrendsLoading(true);
    setTrendsError(null);
    try {
      const data = await getTrends(7);
      setTrends(data);
    } catch (err) {
      setTrendsError(errorMessage(err, "Could not load trends."));
    } finally {
      setTrendsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMeals(filters);
  }, [filters, refreshMeals]);

  useEffect(() => {
    refreshSummary(effectiveDate);
  }, [effectiveDate, refreshSummary]);

  useEffect(() => {
    refreshTrends();
  }, [refreshTrends]);

  const refreshAll = () => {
    refreshMeals(filters);
    refreshSummary(effectiveDate);
    refreshTrends();
  };

  const handleCreate = async (payload) => {
    await createMeal(payload);
    refreshAll();
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    try {
      await deleteMeal(id);
      refreshAll();
    } catch {
      setMealsError("Could not delete meal. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleSelectDay = (date) => {
    setFilters((f) => ({ ...f, date, page: 1 }));
  };

  return (
    <div>
      <h1>Plate</h1>
      <p className="subtitle">Track what you eat against your daily goal.</p>

      <div className="grid-2col">
        <AddMealForm onCreated={handleCreate} />
        <SummaryBar summary={summary} loading={summaryLoading} error={summaryError} />
      </div>

      <TrendsChart
        trends={trends}
        loading={trendsLoading}
        error={trendsError}
        selectedDate={filters.date}
        onSelectDay={handleSelectDay}
        goalKcal={summary?.goal_kcal}
      />

      <div className="panel">
        <h2>Meals</h2>
        <FilterBar filters={filters} onChange={setFilters} />
        <MealList
          meals={meals}
          loading={mealsLoading}
          error={mealsError}
          count={mealsCount}
          page={filters.page}
          hasNext={Boolean(mealsNext)}
          onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
          onDelete={handleDelete}
          deletingId={deletingId}
        />
      </div>
    </div>
  );
}

from django.urls import path

from .views import MealDeleteView, MealListCreateView, MealSummaryView, MealTrendsView

urlpatterns = [
    path("", MealListCreateView.as_view(), name="meal-list-create"),
    path("summary/", MealSummaryView.as_view(), name="meal-summary"),
    path("trends/", MealTrendsView.as_view(), name="meal-trends"),
    path("<int:pk>/", MealDeleteView.as_view(), name="meal-delete"),
]

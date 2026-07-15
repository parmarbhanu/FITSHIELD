from django.urls import include, path

urlpatterns = [
    path("api/meals/", include("meals.urls")),
]

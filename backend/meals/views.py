from collections import Counter
from datetime import datetime, time, timedelta, timezone as dt_timezone

from django.conf import settings
from django.db.models import Count, Sum
from django.db.models.functions import Coalesce, TruncDate
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .exceptions import DuplicateMealError
from .models import Meal
from .serializers import MealSerializer
from .utils import normalize_name


def _parse_date_param(value, field_name="date"):
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        raise ValidationError({field_name: "Must be in YYYY-MM-DD format."})


def _day_bounds(day):
    start = datetime.combine(day, time.min, tzinfo=dt_timezone.utc)
    end = start + timedelta(days=1)
    return start, end


class MealListCreateView(generics.ListCreateAPIView):
    serializer_class = MealSerializer

    def get_queryset(self):
        qs = Meal.objects.all()
        params = self.request.query_params

        date_str = params.get("date")
        if date_str:
            day = _parse_date_param(date_str)
            start, end = _day_bounds(day)
            qs = qs.filter(eaten_at__gte=start, eaten_at__lt=end)

        tag = params.get("tag")
        if tag:
            if tag not in settings.ALLOWED_TAGS:
                raise ValidationError(
                    {"tag": f"Invalid tag. Allowed: {', '.join(settings.ALLOWED_TAGS)}."}
                )
            qs = qs.filter(tags__contains=[tag])

        search = params.get("search")
        if search:
            qs = qs.filter(name__icontains=search)

        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self._check_duplicate(serializer.validated_data)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def _check_duplicate(self, validated_data):
        """
        Single extra query bounded by the +/-30min eaten_at index range;
        normalization comparison happens in Python over that small candidate
        set only (never over the whole table).
        """
        eaten_at = validated_data["eaten_at"]
        window_start = eaten_at - timedelta(minutes=30)
        window_end = eaten_at + timedelta(minutes=30)
        normalized_new = normalize_name(validated_data["name"])

        candidates = Meal.objects.filter(
            eaten_at__gte=window_start, eaten_at__lte=window_end
        ).only("id", "name")

        for candidate in candidates:
            if normalize_name(candidate.name) == normalized_new:
                raise DuplicateMealError()


class MealDeleteView(generics.DestroyAPIView):
    queryset = Meal.objects.all()
    serializer_class = MealSerializer


class MealSummaryView(APIView):
    def get(self, request):
        date_str = request.query_params.get("date")
        day = _parse_date_param(date_str) if date_str else timezone.now().date()
        start, end = _day_bounds(day)

        qs = Meal.objects.filter(eaten_at__gte=start, eaten_at__lt=end)

        # Query 1: all numeric aggregation computed in the DB.
        agg = qs.aggregate(
            total_calories=Coalesce(Sum("calories"), 0),
            protein_g=Coalesce(Sum("protein_g"), 0.0),
            carbs_g=Coalesce(Sum("carbs_g"), 0.0),
            fat_g=Coalesce(Sum("fat_g"), 0.0),
            meal_count=Count("id"),
        )

        # Query 2 (documented tradeoff, see README): only the tags column
        # for this single day's rows, ranked in Python via Counter. Bounded
        # to one day's meals, not a full-table fetch-and-loop.
        tag_counter = Counter()
        for tags in qs.values_list("tags", flat=True):
            tag_counter.update(tags)
        top_tags = [tag for tag, _ in tag_counter.most_common(3)]

        goal_kcal = settings.DAILY_GOAL_KCAL
        total_calories = agg["total_calories"]

        return Response(
            {
                "date": day.isoformat(),
                "total_calories": total_calories,
                "goal_kcal": goal_kcal,
                "remaining_kcal": goal_kcal - total_calories,
                "macros": {
                    "protein_g": agg["protein_g"],
                    "carbs_g": agg["carbs_g"],
                    "fat_g": agg["fat_g"],
                },
                "meal_count": agg["meal_count"],
                "top_tags": top_tags,
            }
        )


class MealTrendsView(APIView):
    def get(self, request):
        days_str = request.query_params.get("days", "7")
        try:
            days = int(days_str)
        except ValueError:
            return Response({"days": "Must be an integer."}, status=status.HTTP_400_BAD_REQUEST)

        if days < 1 or days > 30:
            return Response(
                {"days": "Must be between 1 and 30."}, status=status.HTTP_400_BAD_REQUEST
            )

        today = timezone.now().date()
        start_date = today - timedelta(days=days - 1)
        start_dt, _ = _day_bounds(start_date)
        _, end_dt = _day_bounds(today)

        # The one and only DB query: grouped per-day totals for days that
        # actually have meals. Evaluated once, right here.
        rows = (
            Meal.objects.filter(eaten_at__gte=start_dt, eaten_at__lt=end_dt)
            .annotate(day=TruncDate("eaten_at"))
            .values("day")
            .annotate(calories=Sum("calories"), meal_count=Count("id"))
            .order_by("day")
        )
        by_day = {row["day"]: row for row in rows}

        # Gap-filling happens here, in Python — the DB only returns rows
        # for days that have data, so every missing day is merged in as a
        # zero entry rather than requeried.
        series = []
        for offset in range(days):
            d = start_date + timedelta(days=offset)
            row = by_day.get(d)
            series.append(
                {
                    "date": d.isoformat(),
                    "calories": row["calories"] if row else 0,
                    "meal_count": row["meal_count"] if row else 0,
                }
            )

        goal_kcal = settings.DAILY_GOAL_KCAL
        total = sum(entry["calories"] for entry in series)
        avg_daily_kcal = round(total / days) if days else 0
        best_day = max(series, key=lambda entry: entry["calories"])
        days_over_goal = sum(1 for entry in series if entry["calories"] > goal_kcal)

        return Response(
            {
                "days": days,
                "series": series,
                "avg_daily_kcal": avg_daily_kcal,
                "best_day": {"date": best_day["date"], "calories": best_day["calories"]},
                "days_over_goal": days_over_goal,
            }
        )

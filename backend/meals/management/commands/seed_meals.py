import json
from datetime import datetime, time, timedelta, timezone as dt_timezone

from django.conf import settings
from django.core.management.base import BaseCommand

from meals.models import Meal


class Command(BaseCommand):
    help = "Load seed_meals.json into the Meal table (idempotent — skips if data already exists)."

    def handle(self, *args, **options):
        if Meal.objects.exists():
            self.stdout.write("Meals already present, skipping seed.")
            return

        seed_path = settings.BASE_DIR / "seed_meals.json"
        with open(seed_path, encoding="utf-8") as f:
            raw = json.load(f)

        today_start = datetime.combine(
            datetime.now(dt_timezone.utc).date(), time.min, tzinfo=dt_timezone.utc
        )

        meals = []
        for entry in raw:
            eaten_at = today_start - timedelta(days=entry["days_ago"])
            eaten_at = eaten_at.replace(hour=entry["hour"], minute=entry["minute"])
            meals.append(
                Meal(
                    name=entry["name"],
                    calories=entry["calories"],
                    protein_g=entry["protein_g"],
                    carbs_g=entry["carbs_g"],
                    fat_g=entry["fat_g"],
                    tags=entry["tags"],
                    eaten_at=eaten_at,
                )
            )

        Meal.objects.bulk_create(meals)
        self.stdout.write(self.style.SUCCESS(f"Seeded {len(meals)} meals."))

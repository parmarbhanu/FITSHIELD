from django.contrib.postgres.fields import ArrayField
from django.contrib.postgres.indexes import GinIndex
from django.db import models


class Meal(models.Model):
    name = models.CharField(max_length=100)
    calories = models.PositiveIntegerField()
    protein_g = models.FloatField()
    carbs_g = models.FloatField()
    fat_g = models.FloatField()
    tags = ArrayField(models.CharField(max_length=20), default=list, blank=True)
    eaten_at = models.DateTimeField()

    class Meta:
        indexes = [
            # Range-scanned by date filtering, trends grouping, and the
            # duplicate-guard +/-30min window query — all hit this directly.
            models.Index(fields=["eaten_at"], name="meals_eaten_at_idx"),
            # GIN index enables efficient tags__contains=[...] containment
            # lookups instead of a full scan per filter request.
            GinIndex(fields=["tags"], name="meals_tags_gin_idx"),
        ]
        ordering = ["-eaten_at"]

    def __str__(self):
        return f"{self.name} ({self.calories} kcal)"

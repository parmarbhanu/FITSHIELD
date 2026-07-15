from django.conf import settings
from django.utils import timezone
from rest_framework import serializers

from .models import Meal


class MealSerializer(serializers.ModelSerializer):
    calories = serializers.IntegerField(min_value=1, max_value=5000)
    protein_g = serializers.FloatField(min_value=0)
    carbs_g = serializers.FloatField(min_value=0)
    fat_g = serializers.FloatField(min_value=0)
    tags = serializers.ListField(
        child=serializers.CharField(), allow_empty=True, required=True
    )

    class Meta:
        model = Meal
        fields = [
            "id",
            "name",
            "calories",
            "protein_g",
            "carbs_g",
            "fat_g",
            "tags",
            "eaten_at",
        ]

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("This field may not be blank.")
        if len(value) > 100:
            raise serializers.ValidationError("Ensure this field has no more than 100 characters.")
        return value

    def validate_tags(self, value):
        invalid = sorted(set(value) - set(settings.ALLOWED_TAGS))
        if invalid:
            raise serializers.ValidationError(
                f"Invalid tag(s): {', '.join(invalid)}. Allowed: {', '.join(settings.ALLOWED_TAGS)}."
            )
        return value

    def validate_eaten_at(self, value):
        if value > timezone.now():
            raise serializers.ValidationError("eaten_at cannot be in the future.")
        return value

from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.views import exception_handler


class DuplicateMealError(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "A meal with this name already exists within 30 minutes of eaten_at."
    default_code = "duplicate_meal"

    def __init__(self, detail=None):
        super().__init__(detail={"detail": detail or self.default_detail})


def custom_exception_handler(exc, context):
    """
    Delegates to DRF's default handler, which already returns per-field
    {"field": ["reason"]} bodies for serializer ValidationErrors — that
    satisfies the "name the exact field and reason" requirement with no
    extra wrapping needed.
    """
    return exception_handler(exc, context)

from datetime import timedelta

from django.utils import timezone
from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import User

ACTIVITY_WRITE_INTERVAL = timedelta(minutes=5)


class ActivityTrackingJWTAuthentication(JWTAuthentication):
    """JWTAuthentication that also stamps User.last_activity, at most once
    per ACTIVITY_WRITE_INTERVAL per user, so the admin directory can show
    when each account was last used without a DB write per request.

    Deliberately never touches last_login: Django's password-reset tokens
    hash last_login, so bumping it on every request would invalidate
    outstanding reset links."""

    def authenticate(self, request):
        result = super().authenticate(request)
        if result is not None:
            user = result[0]
            now = timezone.now()
            if user.last_activity is None or now - user.last_activity >= ACTIVITY_WRITE_INTERVAL:
                # queryset update: no post_save signal, no clobbering other fields.
                User.objects.filter(pk=user.pk).update(last_activity=now)
                user.last_activity = now
        return result

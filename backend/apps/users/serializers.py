from rest_framework import serializers

from apps.accounts.models import Account
from apps.users.models import Guardianship, User


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    currency = serializers.ChoiceField(
        choices=Account.Currency.choices,
        write_only=True,
        required=False,
        help_text="Display currency for this user's account -- for presentation only, no conversion is performed.",
    )
    has_usable_password = serializers.SerializerMethodField()
    google_linked = serializers.SerializerMethodField()

    class Meta:
        model = User

        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "password",
            "currency",
            "is_staff",
            "language",
            "has_usable_password",
            "google_linked",
            "last_login",
            "last_activity",
        ]
        read_only_fields = ["id", "is_staff", "last_login", "last_activity"]

    def get_has_usable_password(self, obj):
        """False for accounts created solely via Google sign-in (see
        apps.users.services.GoogleAuthService._create_parent) -- the
        frontend uses this to hide the "change password" control, since
        there's no password to change."""
        return obj.has_usable_password()

    def get_google_linked(self, obj):
        """Whether this account can sign in with Google (google_sub set) --
        the raw sub is never exposed."""
        return obj.google_sub is not None

    def create(self, validated_data):
        currency = validated_data.pop("currency", Account.Currency.USD)
        password = validated_data.pop("password")
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        user.account.currency = currency
        user.account.save(update_fields=["currency"])
        return user

    def update(self, instance, validated_data):
        currency = validated_data.pop("currency", None)
        password = validated_data.pop("password", None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        if password:
            instance.set_password(password)
        instance.save()
        if currency:
            instance.account.currency = currency
            instance.account.save(update_fields=["currency"])
        return instance


class GuardianshipSerializer(serializers.ModelSerializer):
    parent_username = serializers.CharField(source="parent.username", read_only=True)
    child_username = serializers.CharField(source="child.username", read_only=True)
    username = serializers.CharField(
        write_only=True,
        required=False,
        help_text="Username of an existing parent to link as an additional guardian; defaults to the requester (self-link).",
    )

    class Meta:
        model = Guardianship
        fields = ["id", "parent", "parent_username", "child", "child_username", "username", "is_creator", "created_at"]
        read_only_fields = ["id", "parent", "is_creator", "created_at"]

    def validate_child(self, value):
        if value.role != User.CHILD:
            raise serializers.ValidationError("child must reference a user with role=child")
        return value

    def validate_username(self, value):
        try:
            return User.objects.get(username=value, role=User.PARENT)
        except User.DoesNotExist:
            raise serializers.ValidationError("no parent account with that username exists")


class ChangePasswordSerializer(serializers.Serializer):
    """Self-service password change -- requires the caller's current
    password so a stolen/left-open session can't be used to lock the real
    owner out. `save()` operates on `context["request"].user`; there is no
    `instance`/`create` path, this is never used to set another user's
    password."""

    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate_current_password(self, value):
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("current password is incorrect")
        return value

    def save(self):
        user = self.context["request"].user
        user.set_password(self.validated_data["new_password"])
        user.save(update_fields=["password"])
        return user


class ResetPasswordSerializer(serializers.Serializer):
    """Guardian-initiated password reset for a child they guard -- no
    current password required (the parent isn't the account owner; see
    ChangePasswordSerializer for the self-service version that is).
    `save()` sets the password on `context["user"]` (the target child,
    already permission-checked by CanResetChildPassword). Also backs
    PasswordResetView, where `context["user"]` is the account an
    admin-issued reset link resolved to."""

    new_password = serializers.CharField(write_only=True, min_length=8)

    def save(self):
        user = self.context["user"]
        user.set_password(self.validated_data["new_password"])
        user.save(update_fields=["password"])
        return user

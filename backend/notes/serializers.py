import re

from rest_framework import serializers

from .models import Category, Note

COLOR_RE = re.compile(
    r"^(#[0-9a-fA-F]{6}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))$"
)


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "color", "is_default"]
        read_only_fields = ["is_default"]

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Name can't be blank.")
        owner = self.context["request"].user
        clash = Category.objects.filter(owner=owner, name__iexact=value)
        if self.instance is not None:
            clash = clash.exclude(pk=self.instance.pk)
        if clash.exists():
            raise serializers.ValidationError("You already have a category with this name.")
        return value

    def validate_color(self, value):
        if not COLOR_RE.match(value.strip()):
            raise serializers.ValidationError("Use a hex (#rrggbb) or rgb(r,g,b) color.")
        return value.strip()


class NoteSerializer(serializers.ModelSerializer):
    # Preserve the user's text exactly. DRF trims leading/trailing whitespace by
    # default, so a note ending in a space or newline would come back changed —
    # and the editor's autosave, seeing the echo differ from what's on screen,
    # would resave forever. Keep whitespace intact so a save round-trips cleanly.
    title = serializers.CharField(
        max_length=255, required=False, allow_blank=True, trim_whitespace=False
    )
    body = serializers.CharField(
        required=False, allow_blank=True, trim_whitespace=False
    )
    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.none(), required=False
    )
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_color = serializers.CharField(source="category.color", read_only=True)

    class Meta:
        model = Note
        fields = [
            "id",
            "title",
            "body",
            "category",
            "category_name",
            "category_color",
            "position",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["position", "created_at", "updated_at"]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get("request")
        if request is not None and request.user.is_authenticated:
            # Owner-scoped so a note can never point at someone else's category.
            self.fields["category"].queryset = Category.objects.filter(owner=request.user)

    def validate(self, attrs):
        if self.instance is None and attrs.get("category") is None:
            request = self.context["request"]
            attrs["category"] = Category.objects.filter(
                owner=request.user, is_default=True
            ).first()
        return attrs

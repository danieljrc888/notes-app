from django.conf import settings
from django.db import models

# Seeded for every new user so the app matches the design out of the box.
DEFAULT_CATEGORIES = [
    ("Random Thoughts", "rgb(239,156,102)"),
    ("School", "rgb(252,220,148)"),
    ("Personal", "rgb(120,171,168)"),
    ("Drama", "rgb(200,207,160)"),
]


class Category(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="categories"
    )
    name = models.CharField(max_length=50)
    color = models.CharField(max_length=32)
    is_default = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["owner", "name"], name="uniq_category_name_per_owner"
            ),
            models.UniqueConstraint(
                fields=["owner"],
                condition=models.Q(is_default=True),
                name="one_default_category_per_owner",
            ),
        ]

    def __str__(self):
        return self.name


def seed_default_categories(user):
    if user.categories.exists():
        return
    for index, (name, color) in enumerate(DEFAULT_CATEGORIES):
        Category.objects.create(
            owner=user, name=name, color=color, is_default=(index == 0)
        )


class Note(models.Model):
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notes"
    )
    title = models.CharField(max_length=255, blank=True)
    body = models.TextField(blank=True)
    # PROTECT: deleting a category reassigns its notes to the default first (see view).
    category = models.ForeignKey(
        Category, on_delete=models.PROTECT, related_name="notes"
    )
    # Manual drag order; lower comes first. New notes get a smaller value (see view).
    position = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["position", "-created_at"]

    def __str__(self):
        return self.title or f"Note {self.pk}"

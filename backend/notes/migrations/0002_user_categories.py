import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models

DEFAULTS = [
    ("Random Thoughts", "rgb(239,156,102)"),
    ("School", "rgb(252,220,148)"),
    ("Personal", "rgb(120,171,168)"),
    ("Drama", "rgb(200,207,160)"),
]


def seed_and_link(apps, schema_editor):
    Category = apps.get_model("notes", "Category")
    Note = apps.get_model("notes", "Note")
    app_label, model_name = settings.AUTH_USER_MODEL.split(".")
    User = apps.get_model(app_label, model_name)

    for user in User.objects.all():
        if not Category.objects.filter(owner=user).exists():
            for index, (name, color) in enumerate(DEFAULTS):
                Category.objects.create(
                    owner=user, name=name, color=color, is_default=(index == 0)
                )

    for note in Note.objects.all():
        category = Category.objects.filter(owner=note.owner, name=note.category).first()
        if category is None:
            category = Category.objects.filter(
                owner=note.owner, is_default=True
            ).first()
        note.category_new = category
        note.save(update_fields=["category_new"])


def noop(apps, schema_editor):
    pass


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("notes", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="Category",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                ("name", models.CharField(max_length=50)),
                ("color", models.CharField(max_length=32)),
                ("is_default", models.BooleanField(default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "owner",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="categories",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={"ordering": ["created_at", "id"]},
        ),
        migrations.AddConstraint(
            model_name="category",
            constraint=models.UniqueConstraint(
                fields=("owner", "name"), name="uniq_category_name_per_owner"
            ),
        ),
        migrations.AddConstraint(
            model_name="category",
            constraint=models.UniqueConstraint(
                condition=models.Q(is_default=True),
                fields=("owner",),
                name="one_default_category_per_owner",
            ),
        ),
        migrations.AddField(
            model_name="note",
            name="category_new",
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="notes",
                to="notes.category",
            ),
        ),
        migrations.RunPython(seed_and_link, noop),
        migrations.RemoveField(model_name="note", name="category"),
        migrations.RenameField(
            model_name="note", old_name="category_new", new_name="category"
        ),
        migrations.AlterField(
            model_name="note",
            name="category",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="notes",
                to="notes.category",
            ),
        ),
    ]

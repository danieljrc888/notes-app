from django.db import migrations, models


def backfill_positions(apps, schema_editor):
    Note = apps.get_model("notes", "Note")
    User = Note._meta.get_field("owner").remote_field.model
    for user in User.objects.all():
        notes = Note.objects.filter(owner=user).order_by("-created_at")
        for position, note in enumerate(notes):
            note.position = position
            note.save(update_fields=["position"])


def noop(apps, schema_editor):
    pass


class Migration(migrations.Migration):
    dependencies = [
        ("notes", "0002_user_categories"),
    ]

    operations = [
        migrations.AddField(
            model_name="note",
            name="position",
            field=models.IntegerField(default=0),
        ),
        migrations.AlterModelOptions(
            name="note",
            options={"ordering": ["position", "-created_at"]},
        ),
        migrations.RunPython(backfill_positions, noop),
    ]

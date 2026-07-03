from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from notes.models import Note, seed_default_categories

DEMO_EMAIL = "demo@example.com"
DEMO_PASSWORD = "notes-demo-123"

# (category, days ago, title, body) — days ago distinct so ordering is stable
SEED_NOTES = [
    (
        "Random Thoughts",
        0,
        "Grocery List",
        "- Milk\n- Eggs\n- Bread\n- Bananas\n- Spinach",
    ),
    (
        "School",
        1,
        "Meeting with Team",
        "Discuss project timeline and milestones. Review budget and resource "
        "allocation. Address any blockers and plan next steps.",
    ),
    (
        "School",
        14,
        "Note Title",
        "Note content...",
    ),
    (
        "Random Thoughts",
        15,
        "Vacation Ideas",
        "- Visit Bali for beaches and culture\n"
        "- Explore the historic sites in Rome\n"
        "- Go hiking in the Swiss Alps\n"
        "- Relax in the hot springs of Iceland",
    ),
    (
        "Personal",
        30,
        "Note Title",
        "Lately, I've been on a quest to discover new books to read. I've come "
        "across several recommendations that have piqued my interest. \"The "
        "Alchemist\" by Paulo Coelho is at the top of my list, given its "
        "reputation as a life-changing read. I've also heard great things about "
        "\"Educated\" by Tara Westover and \"Becoming\" by Michelle Obama. Each "
        "of these books offers a different perspective and promises to be both "
        "inspiring and thought-provoking. I'm looking forward to diving into "
        "these stories and expanding my literary horizons.",
    ),
    (
        "Random Thoughts",
        31,
        "A Deep and Contemplative Personal Reflection on the Multifaceted and "
        "Ever-Evolving Journey of Life",
        "Life has been a whirlwind of events and emotions lately. I've been "
        "juggling work, personal projects, and relationships, often feeling "
        "like there aren't enough hours in the day.",
    ),
    (
        "School",
        32,
        "Project X Updates",
        "Finalized design mockups and received approval from stakeholders. "
        "Began development on the front-end. Backend integration is scheduled "
        "for next week. Team is on track to meet the deadline.",
    ),
]


class Command(BaseCommand):
    help = "Create the demo user and demo notes (safe to re-run)."

    def handle(self, *args, **options):
        User = get_user_model()
        user, created = User.objects.get_or_create(email=DEMO_EMAIL)
        user.set_password(DEMO_PASSWORD)
        user.save()

        seed_default_categories(user)
        categories = {c.name: c for c in user.categories.all()}

        now = timezone.now()
        for category, days_ago, title, body in SEED_NOTES:
            note, _ = Note.objects.get_or_create(
                owner=user,
                title=title,
                category=categories[category],
                defaults={"body": body},
            )
            # update() bypasses auto_now_add so created_at matches the story
            Note.objects.filter(pk=note.pk).update(
                created_at=now - timedelta(days=days_ago)
            )

        verb = "Created" if created else "Refreshed"
        self.stdout.write(
            self.style.SUCCESS(f"{verb} {DEMO_EMAIL} with {len(SEED_NOTES)} notes.")
        )

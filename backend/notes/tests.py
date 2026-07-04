from datetime import timedelta
from io import StringIO

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Category, Note

User = get_user_model()

NOTES_URL = "/api/notes/"
REORDER_URL = "/api/notes/reorder/"
CATEGORIES_URL = "/api/categories/"


def note_url(note_id):
    return f"{NOTES_URL}{note_id}/"


def category_url(category_id):
    return f"{CATEGORIES_URL}{category_id}/"


class UserSeedingTests(APITestCase):
    def test_new_user_gets_the_four_default_categories(self):
        user = User.objects.create_user(email="fresh@b.com", password="sturdy-pass-1")
        names = list(user.categories.values_list("name", flat=True))
        self.assertEqual(names, ["Random Thoughts", "School", "Personal", "Drama"])
        default = user.categories.get(is_default=True)
        self.assertEqual(default.name, "Random Thoughts")


class NoteAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="a@b.com", password="sturdy-pass-1")
        self.other = User.objects.create_user(email="x@y.com", password="sturdy-pass-1")
        self.default = self.user.categories.get(is_default=True)
        self.school = self.user.categories.get(name="School")
        self.client.force_authenticate(self.user)

    def test_requires_auth(self):
        self.client.force_authenticate(None)
        self.assertEqual(
            self.client.get(NOTES_URL).status_code, status.HTTP_401_UNAUTHORIZED
        )

    def test_create_note(self):
        response = self.client.post(
            NOTES_URL, {"title": "Hi", "body": "Text", "category": self.school.id}
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        note = Note.objects.get(id=response.data["id"])
        self.assertEqual(note.owner, self.user)
        self.assertEqual(note.category, self.school)
        self.assertEqual(response.data["category"], self.school.id)
        self.assertEqual(response.data["category_name"], "School")
        self.assertEqual(response.data["category_color"], self.school.color)

    def test_create_defaults_to_default_category_and_allows_blank_fields(self):
        response = self.client.post(NOTES_URL, {})
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["category"], self.default.id)
        self.assertEqual(response.data["category_name"], "Random Thoughts")
        self.assertEqual(response.data["title"], "")
        self.assertEqual(response.data["body"], "")

    def test_create_rejects_unknown_category(self):
        response = self.client.post(NOTES_URL, {"category": 999999})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("category", response.data)

    def test_create_rejects_another_users_category(self):
        foreign_cat = self.other.categories.get(is_default=True)
        response = self.client.post(NOTES_URL, {"category": foreign_cat.id})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("category", response.data)

    def test_list_only_own_notes_newest_first(self):
        old = Note.objects.create(owner=self.user, title="Old", category=self.default)
        new = Note.objects.create(owner=self.user, title="New", category=self.default)
        Note.objects.filter(pk=old.pk).update(
            created_at=timezone.now() - timedelta(days=2)
        )
        Note.objects.create(
            owner=self.other,
            title="Foreign",
            category=self.other.categories.get(is_default=True),
        )
        response = self.client.get(NOTES_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([n["id"] for n in response.data], [new.id, old.id])

    def test_list_filters_by_category(self):
        Note.objects.create(owner=self.user, title="S", category=self.school)
        Note.objects.create(owner=self.user, title="R", category=self.default)
        response = self.client.get(NOTES_URL, {"category": self.school.id})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([n["title"] for n in response.data], ["S"])

    def test_partial_update_note(self):
        note = Note.objects.create(owner=self.user, title="Old", category=self.school)
        response = self.client.patch(note_url(note.id), {"title": "New"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        note.refresh_from_db()
        self.assertEqual(note.title, "New")
        self.assertEqual(note.category, self.school)

    def test_update_note_category(self):
        note = Note.objects.create(owner=self.user, title="N", category=self.default)
        response = self.client.patch(note_url(note.id), {"category": self.school.id})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        note.refresh_from_db()
        self.assertEqual(note.category, self.school)

    def test_update_preserves_surrounding_whitespace(self):
        # DRF trims whitespace by default; if the saved value differs from what the
        # editor sent, its autosave loop resaves forever. The response must echo
        # exactly what was sent so a note ending in a space/newline round-trips.
        note = Note.objects.create(owner=self.user, title="N", category=self.default)
        payload = {"title": "Groceries ", "body": "- Milk\n"}
        response = self.client.patch(note_url(note.id), payload)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["title"], "Groceries ")
        self.assertEqual(response.data["body"], "- Milk\n")
        note.refresh_from_db()
        self.assertEqual(note.title, "Groceries ")
        self.assertEqual(note.body, "- Milk\n")

    def test_delete_note(self):
        note = Note.objects.create(owner=self.user, category=self.default)
        response = self.client.delete(note_url(note.id))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Note.objects.filter(id=note.id).exists())

    def test_foreign_note_is_404(self):
        foreign = Note.objects.create(
            owner=self.other,
            title="Theirs",
            category=self.other.categories.get(is_default=True),
        )
        self.assertEqual(
            self.client.get(note_url(foreign.id)).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.patch(note_url(foreign.id), {"title": "Hacked"}).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.delete(note_url(foreign.id)).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        foreign.refresh_from_db()
        self.assertEqual(foreign.title, "Theirs")

    def test_new_note_lands_on_top_of_the_order(self):
        first = self.client.post(NOTES_URL, {"title": "First", "category": self.default.id})
        second = self.client.post(NOTES_URL, {"title": "Second", "category": self.default.id})
        ids = [n["id"] for n in self.client.get(NOTES_URL).data]
        self.assertEqual(ids, [second.data["id"], first.data["id"]])

    def test_reorder_persists_new_order(self):
        a = Note.objects.create(owner=self.user, title="A", category=self.default)
        b = Note.objects.create(owner=self.user, title="B", category=self.default)
        c = Note.objects.create(owner=self.user, title="C", category=self.default)
        response = self.client.post(
            REORDER_URL, {"order": [c.id, a.id, b.id]}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        ids = [n["id"] for n in self.client.get(NOTES_URL).data]
        self.assertEqual(ids, [c.id, a.id, b.id])
        for note, position in ((c, 0), (a, 1), (b, 2)):
            note.refresh_from_db()
            self.assertEqual(note.position, position)

    def test_reorder_ignores_foreign_and_unknown_ids(self):
        a = Note.objects.create(owner=self.user, title="A", category=self.default)
        foreign = Note.objects.create(
            owner=self.other,
            title="F",
            category=self.other.categories.get(is_default=True),
        )
        response = self.client.post(
            REORDER_URL, {"order": [foreign.id, 999999, a.id]}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        a.refresh_from_db()
        foreign.refresh_from_db()
        self.assertEqual(a.position, 0)
        self.assertEqual(foreign.position, 0)

    def test_reorder_requires_a_list(self):
        response = self.client.post(REORDER_URL, {"order": "nope"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class CategoryAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="a@b.com", password="sturdy-pass-1")
        self.other = User.objects.create_user(email="x@y.com", password="sturdy-pass-1")
        self.default = self.user.categories.get(is_default=True)
        self.client.force_authenticate(self.user)

    def test_requires_auth(self):
        self.client.force_authenticate(None)
        self.assertEqual(
            self.client.get(CATEGORIES_URL).status_code, status.HTTP_401_UNAUTHORIZED
        )

    def test_list_only_own_categories(self):
        response = self.client.get(CATEGORIES_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 4)
        own_ids = set(self.user.categories.values_list("id", flat=True))
        self.assertTrue(all(c["id"] in own_ids for c in response.data))

    def test_create_category(self):
        response = self.client.post(
            CATEGORIES_URL, {"name": "Work", "color": "rgb(130,160,200)"}
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertFalse(response.data["is_default"])
        category = Category.objects.get(id=response.data["id"])
        self.assertEqual(category.owner, self.user)
        self.assertEqual(category.name, "Work")

    def test_create_rejects_duplicate_name_case_insensitive(self):
        response = self.client.post(
            CATEGORIES_URL, {"name": "school", "color": "#aabbcc"}
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("name", response.data)

    def test_create_rejects_blank_name(self):
        response = self.client.post(CATEGORIES_URL, {"name": "  ", "color": "#aabbcc"})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("name", response.data)

    def test_create_rejects_bad_color(self):
        response = self.client.post(CATEGORIES_URL, {"name": "Work", "color": "blurple"})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("color", response.data)

    def test_rename_and_recolor_category(self):
        category = self.user.categories.get(name="School")
        response = self.client.patch(
            category_url(category.id), {"name": "Studies", "color": "#123456"}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        category.refresh_from_db()
        self.assertEqual(category.name, "Studies")
        self.assertEqual(category.color, "#123456")

    def test_delete_category_reassigns_its_notes_to_default(self):
        category = self.user.categories.get(name="School")
        note = Note.objects.create(owner=self.user, title="Homework", category=category)
        response = self.client.delete(category_url(category.id))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Category.objects.filter(id=category.id).exists())
        note.refresh_from_db()
        self.assertEqual(note.category, self.default)

    def test_cannot_delete_default_category(self):
        response = self.client.delete(category_url(self.default.id))
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertTrue(Category.objects.filter(id=self.default.id).exists())

    def test_cannot_touch_another_users_category(self):
        foreign = self.other.categories.get(name="School")
        self.assertEqual(
            self.client.get(category_url(foreign.id)).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.delete(category_url(foreign.id)).status_code,
            status.HTTP_404_NOT_FOUND,
        )


class SeedDemoTests(APITestCase):
    def test_seed_demo_is_idempotent(self):
        call_command("seed_demo", stdout=StringIO())
        call_command("seed_demo", stdout=StringIO())
        user = User.objects.get(email="demo@example.com")
        self.assertTrue(user.check_password("notes-demo-123"))
        self.assertEqual(user.categories.count(), 4)
        notes = list(user.notes.all())
        self.assertEqual(len(notes), 7)
        self.assertEqual(notes[0].title, "Grocery List")
        created = [n.created_at for n in notes]
        self.assertEqual(created, sorted(created, reverse=True))

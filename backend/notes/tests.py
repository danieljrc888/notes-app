from datetime import timedelta
from io import StringIO

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Note

User = get_user_model()

NOTES_URL = "/api/notes/"


def detail_url(note_id):
    return f"{NOTES_URL}{note_id}/"


class NoteAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="a@b.com", password="sturdy-pass-1")
        self.other = User.objects.create_user(email="x@y.com", password="sturdy-pass-1")
        self.client.force_authenticate(self.user)

    def test_requires_auth(self):
        self.client.force_authenticate(None)
        self.assertEqual(
            self.client.get(NOTES_URL).status_code, status.HTTP_401_UNAUTHORIZED
        )

    def test_create_note(self):
        response = self.client.post(
            NOTES_URL, {"title": "Hi", "body": "Text", "category": "School"}
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        note = Note.objects.get(id=response.data["id"])
        self.assertEqual(note.owner, self.user)
        self.assertEqual(
            {k: response.data[k] for k in ["title", "body", "category"]},
            {"title": "Hi", "body": "Text", "category": "School"},
        )
        self.assertIn("created_at", response.data)
        self.assertIn("updated_at", response.data)

    def test_create_defaults_category_and_allows_blank_fields(self):
        response = self.client.post(NOTES_URL, {})
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["category"], "Random Thoughts")
        self.assertEqual(response.data["title"], "")
        self.assertEqual(response.data["body"], "")

    def test_create_invalid_category(self):
        response = self.client.post(NOTES_URL, {"category": "Work"})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("category", response.data)

    def test_list_only_own_notes_newest_first(self):
        old = Note.objects.create(owner=self.user, title="Old")
        new = Note.objects.create(owner=self.user, title="New")
        Note.objects.filter(pk=old.pk).update(
            created_at=timezone.now() - timedelta(days=2)
        )
        Note.objects.create(owner=self.other, title="Foreign")
        response = self.client.get(NOTES_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([n["id"] for n in response.data], [new.id, old.id])

    def test_list_filters_by_category(self):
        Note.objects.create(owner=self.user, title="S", category="School")
        Note.objects.create(owner=self.user, title="P", category="Personal")
        response = self.client.get(NOTES_URL, {"category": "School"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([n["title"] for n in response.data], ["S"])

    def test_retrieve_note(self):
        note = Note.objects.create(owner=self.user, title="Mine", body="B")
        response = self.client.get(detail_url(note.id))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["title"], "Mine")

    def test_partial_update_note(self):
        note = Note.objects.create(owner=self.user, title="Old", category="School")
        response = self.client.patch(detail_url(note.id), {"title": "New"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        note.refresh_from_db()
        self.assertEqual(note.title, "New")
        self.assertEqual(note.category, "School")

    def test_delete_note(self):
        note = Note.objects.create(owner=self.user)
        response = self.client.delete(detail_url(note.id))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Note.objects.filter(id=note.id).exists())

    def test_foreign_note_is_404(self):
        foreign = Note.objects.create(owner=self.other, title="Theirs")
        self.assertEqual(
            self.client.get(detail_url(foreign.id)).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.patch(detail_url(foreign.id), {"title": "Hacked"}).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.delete(detail_url(foreign.id)).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        foreign.refresh_from_db()
        self.assertEqual(foreign.title, "Theirs")


class SeedDemoTests(APITestCase):
    def test_seed_demo_is_idempotent(self):
        call_command("seed_demo", stdout=StringIO())
        call_command("seed_demo", stdout=StringIO())
        user = User.objects.get(email="demo@example.com")
        self.assertTrue(user.check_password("notes-demo-123"))
        notes = list(user.notes.all())
        self.assertEqual(len(notes), 7)
        self.assertEqual(notes[0].title, "Grocery List")
        created = [n.created_at for n in notes]
        self.assertEqual(created, sorted(created, reverse=True))

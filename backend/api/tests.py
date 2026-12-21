from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase


class NotesApiTests(APITestCase):
    def setUp(self):
        self.alice = User.objects.create_user(username="alice", password="alice_password_123")
        self.bob = User.objects.create_user(username="bob", password="bob_password_123")

    def _auth_as(self, username, password):
        res = self.client.post(
            "/api/token/",
            {"username": username, "password": password},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_register_and_login(self):
        reg = self.client.post(
            "/api/user/register/",
            {"username": "charlie", "password": "charlie_password_123"},
            format="json",
        )
        self.assertEqual(reg.status_code, status.HTTP_201_CREATED)
        self._auth_as("charlie", "charlie_password_123")
        notes_res = self.client.get("/api/notes/")
        self.assertEqual(notes_res.status_code, status.HTTP_200_OK)
        self.assertEqual(notes_res.data, [])

    def test_create_edit_pin_and_delete_note(self):
        self._auth_as("alice", "alice_password_123")
        create_res = self.client.post(
            "/api/notes/",
            {
                "title": "Plan trip",
                "content": "Book train tickets",
                "note_date": "2026-12-25",
                "tag": "Personal",
                "pinned": True,
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        note_id = create_res.data["id"]
        self.assertEqual(create_res.data["note_date"], "2026-12-25")
        self.assertEqual(create_res.data["tag"], "Personal")
        self.assertTrue(create_res.data["pinned"])

        patch_res = self.client.patch(
            f"/api/notes/{note_id}/",
            {"title": "Plan winter trip", "tag": "Work", "pinned": False},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data["title"], "Plan winter trip")
        self.assertEqual(patch_res.data["tag"], "Work")
        self.assertFalse(patch_res.data["pinned"])

        del_res = self.client.delete(f"/api/notes/delete/{note_id}/")
        self.assertEqual(del_res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(self.client.get("/api/notes/").data, [])

    def test_user_cannot_access_or_modify_other_users_note(self):
        self._auth_as("alice", "alice_password_123")
        note = self.client.post(
            "/api/notes/",
            {"title": "Secret", "content": "Private note"},
            format="json",
        ).data

        self._auth_as("bob", "bob_password_123")
        self.assertEqual(self.client.get("/api/notes/").data, [])
        self.assertEqual(
            self.client.patch(f"/api/notes/{note['id']}/", {"title": "Hacked"}, format="json").status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.delete(f"/api/notes/delete/{note['id']}/").status_code,
            status.HTTP_404_NOT_FOUND,
        )

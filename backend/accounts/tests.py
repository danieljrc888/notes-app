from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

User = get_user_model()

SIGNUP_URL = "/api/auth/signup/"
LOGIN_URL = "/api/auth/login/"
LOGOUT_URL = "/api/auth/logout/"
ME_URL = "/api/auth/me/"


class SignupTests(APITestCase):
    def test_signup_creates_user_and_returns_token(self):
        response = self.client.post(
            SIGNUP_URL, {"email": "a@b.com", "password": "sturdy-pass-1"}
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(len(response.data["token"]), 40)
        user = User.objects.get(email="a@b.com")
        self.assertEqual(response.data["user"], {"id": user.id, "email": "a@b.com"})
        self.assertEqual(Token.objects.get(user=user).key, response.data["token"])
        self.assertTrue(user.check_password("sturdy-pass-1"))

    def test_signup_duplicate_email(self):
        User.objects.create_user(email="a@b.com", password="sturdy-pass-1")
        response = self.client.post(
            SIGNUP_URL, {"email": "a@b.com", "password": "sturdy-pass-2"}
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data["email"], ["user with this email already exists."]
        )

    def test_signup_duplicate_email_case_variant(self):
        User.objects.create_user(email="a@b.com", password="sturdy-pass-1")
        for variant in ["a@B.com", "A@b.com"]:
            response = self.client.post(
                SIGNUP_URL, {"email": variant, "password": "sturdy-pass-2"}
            )
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
            self.assertEqual(
                response.data["email"], ["user with this email already exists."]
            )
        self.assertEqual(User.objects.count(), 1)

    def test_signup_normalizes_email_domain(self):
        response = self.client.post(
            SIGNUP_URL, {"email": "dan@EXAMPLE.com", "password": "sturdy-pass-1"}
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(User.objects.filter(email="dan@example.com").exists())

    def test_signup_weak_password(self):
        for weak in ["short", "password", "12345678"]:
            response = self.client.post(
                SIGNUP_URL, {"email": "weak@b.com", "password": weak}
            )
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
            self.assertIn("password", response.data)
        self.assertFalse(User.objects.filter(email="weak@b.com").exists())


class LoginTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="a@b.com", password="sturdy-pass-1"
        )

    def test_login_returns_token(self):
        response = self.client.post(
            LOGIN_URL, {"email": "a@b.com", "password": "sturdy-pass-1"}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["token"], Token.objects.get(user=self.user).key)
        self.assertEqual(
            response.data["user"], {"id": self.user.id, "email": "a@b.com"}
        )

    def test_login_wrong_password(self):
        response = self.client.post(
            LOGIN_URL, {"email": "a@b.com", "password": "wrong-pass-1"}
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data["non_field_errors"],
            ["Unable to log in with provided credentials."],
        )


class LogoutAndMeTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="a@b.com", password="sturdy-pass-1"
        )
        self.token = Token.objects.create(user=self.user)

    def authenticate(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.token.key}")

    def test_logout_deletes_token(self):
        self.authenticate()
        response = self.client.post(LOGOUT_URL)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Token.objects.filter(user=self.user).exists())
        self.assertEqual(
            self.client.get(ME_URL).status_code, status.HTTP_401_UNAUTHORIZED
        )

    def test_me_returns_current_user(self):
        self.authenticate()
        response = self.client.get(ME_URL)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {"id": self.user.id, "email": "a@b.com"})

    def test_me_requires_auth(self):
        response = self.client.get(ME_URL)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

import json
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from google.genai.errors import APIError
from pydantic import SecretStr

from app.main import app
from app.services.content_studio import ContentStudioSettings


class ContentStudioApiTests(unittest.TestCase):
    def setUp(self) -> None:
        self.client = TestClient(app)
        self.settings = ContentStudioSettings(gemini_api_key=SecretStr("test-key-not-real"))

    def _mock_gemini_text(self, text: str):
        return patch(
            "app.services.content_studio.genai.Client",
            return_value=SimpleNamespace(
                models=SimpleNamespace(
                    generate_content=unittest.mock.Mock(return_value=SimpleNamespace(text=text))
                )
            ),
        )

    def test_status_never_exposes_api_key(self) -> None:
        with patch("app.services.content_studio.get_settings", return_value=self.settings):
            response = self.client.get("/api/content-studio/status")

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["configured"])
        self.assertEqual(response.json()["model"], "gemini-2.5-flash")
        self.assertNotIn("test-key-not-real", response.text)

    def test_generate_captions_returns_three_mocked_results(self) -> None:
        payload = {"captions": ["First caption", "Second caption", "Third caption"]}
        with patch("app.services.content_studio.get_settings", return_value=self.settings):
            with self._mock_gemini_text(json.dumps(payload)):
                response = self.client.post("/api/content-studio/captions", json={
                    "topic": "coffee launch",
                    "platform": "Instagram",
                    "post_type": "Reel",
                    "tone": "playful",
                })

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), payload)

    def test_generate_hashtags_returns_mocked_results(self) -> None:
        payload = {"hashtags": ["#coffee", "#morning"]}
        with patch("app.services.content_studio.get_settings", return_value=self.settings):
            with self._mock_gemini_text(json.dumps(payload)):
                response = self.client.post("/api/content-studio/hashtags", json={
                    "topic": "coffee launch",
                    "platform": "Instagram",
                    "caption": "A fresh morning cup",
                })

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), payload)

    def test_generate_content_ideas_returns_five_mocked_results(self) -> None:
        payload = {"ideas": [{"title": f"Idea {number}", "description": f"Description {number}"} for number in range(1, 6)]}
        with patch("app.services.content_studio.get_settings", return_value=self.settings):
            with self._mock_gemini_text(json.dumps(payload)):
                response = self.client.post("/api/content-studio/ideas", json={
                    "topic": "coffee launch",
                    "platform": "Instagram",
                    "target_audience": "Students",
                })

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), payload)

    def test_improve_caption_returns_mocked_result(self) -> None:
        payload = {"caption": "A brighter start to your morning."}
        with patch("app.services.content_studio.get_settings", return_value=self.settings):
            with self._mock_gemini_text(json.dumps(payload)):
                response = self.client.post("/api/content-studio/improve-caption", json={
                    "caption": "coffee in the morning",
                    "platform": "Instagram",
                    "tone": "warm",
                })

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), payload)

    def test_invalid_input_is_rejected(self) -> None:
        response = self.client.post("/api/content-studio/captions", json={
            "topic": " ",
            "platform": "Instagram",
            "post_type": "Reel",
            "tone": "playful",
        })

        self.assertEqual(response.status_code, 422)

    def test_missing_api_key_returns_safe_configuration_error(self) -> None:
        settings_without_key = ContentStudioSettings(gemini_api_key=None)
        with patch("app.services.content_studio.get_settings", return_value=settings_without_key):
            response = self.client.post("/api/content-studio/captions", json={
                "topic": "coffee launch",
                "platform": "Instagram",
                "post_type": "Reel",
                "tone": "playful",
            })

        self.assertEqual(response.status_code, 503)
        self.assertIn("GEMINI_API_KEY", response.json()["detail"])
        self.assertNotIn("test-key-not-real", response.text)

    def test_quota_error_returns_safe_message(self) -> None:
        settings = self.settings
        quota_error = APIError(429, {"error": {"message": "sensitive provider response"}})
        with patch("app.services.content_studio.get_settings", return_value=settings):
            with patch("app.services.content_studio.genai.Client") as client_class:
                client_class.return_value.models.generate_content.side_effect = quota_error
                response = self.client.post("/api/content-studio/hashtags", json={
                    "topic": "coffee",
                    "platform": "Instagram",
                })

        self.assertEqual(response.status_code, 429)
        self.assertIn("quota or rate limit", response.json()["detail"])
        self.assertNotIn("sensitive provider response", response.text)

    def test_invalid_credentials_return_safe_message(self) -> None:
        credentials_error = APIError(403, {"error": {"message": "secret credential details"}})
        with patch("app.services.content_studio.get_settings", return_value=self.settings):
            with patch("app.services.content_studio.genai.Client") as client_class:
                client_class.return_value.models.generate_content.side_effect = credentials_error
                response = self.client.post("/api/content-studio/improve-caption", json={
                    "caption": "Original caption",
                    "platform": "Instagram",
                    "tone": "friendly",
                })

        self.assertEqual(response.status_code, 502)
        self.assertIn("Check the API key", response.json()["detail"])
        self.assertNotIn("secret credential details", response.text)


if __name__ == "__main__":
    unittest.main()


import os

from dotenv import load_dotenv
from google import genai

load_dotenv()


def generate_gemini_response(prompt: str) -> str:
    """
    Send a prompt to Google Gemini and return its text response.
    """

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError(
            "Gemini API key is missing. Please configure GEMINI_API_KEY in backend/.env."
        )

    model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

    client = genai.Client(api_key=api_key)

    response = client.models.generate_content(
        model=model,
        contents=prompt
    )

    if not response.text:
        raise RuntimeError("Gemini returned an empty response.")

    return response.text.strip()

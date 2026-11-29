
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.gemini_service import generate_gemini_response

router = APIRouter(prefix="/ai", tags=["AI Testing"])


class PromptRequest(BaseModel):
    prompt: str


@router.post("/test")
def test_gemini(request: PromptRequest):
    try:
        result = generate_gemini_response(request.prompt)

        return {
            "status": "success",
            "response": result
        }

    except ValueError as error:
        print(f"Configuration Error: {error}")

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

    except Exception as error:
        # Print the actual error in the backend terminal for debugging.
        # Never return sensitive error details to the frontend.
        print(f"Gemini Error: {type(error).__name__}: {error}")

        raise HTTPException(
            status_code=502,
            detail="Gemini API request failed. Check backend terminal for details."
        )


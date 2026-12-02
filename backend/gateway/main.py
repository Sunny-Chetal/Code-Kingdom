import os
import httpx
from dotenv import load_dotenv
from urllib.parse import urlencode

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from services.core.schemas import ChallengeSubmission, CodingQuestionCreate, CodingQuestionUpdate

load_dotenv()

app = FastAPI(title="Code Kingdom API Gateway")
CORE_SERVICE_URL = os.getenv("CORE_SERVICE_URL", "http://127.0.0.1:8001")
LOGIN_SERVICE_URL = os.getenv("LOGIN_SERVICE_URL", "http://127.0.0.1:8002").rstrip("/")

app.add_middleware(
    # Reference: (https://fastapi.tiangolo.com/tutorial/cors/)
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:4173",
                   "http://127.0.0.1:4173", ],
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=True,
)

@app.get("/health")
def health():
    return {"status": "ok", "service": "gateway"}

@app.get("/api/health")
async def core_health():
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            response = await client.get(f"{CORE_SERVICE_URL}/health")
            response.raise_for_status()
            return response.json()
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Core service unavailable")

@app.post("/api/challenge-submissions", status_code=201)
async def submit_answer(submission: ChallengeSubmission):  # Forwards answers to the core service.
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(
                f"{CORE_SERVICE_URL}/challenge-submissions",
                json=submission.model_dump(),
            )
    except httpx.RequestError:
        raise HTTPException(
            status_code=502,
            detail="Core service unavailable",
        )

    if response.is_error:
        raise HTTPException(
            status_code=response.status_code,
            detail=response.json().get("detail", "Could not submit the answer"),
        )

    return response.json()


# ---------- Coding questions: forwarded unchanged to the core service ----------

async def forward_to_core(method: str, path: str, payload: dict | None = None):
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.request(method, f"{CORE_SERVICE_URL}{path}", json=payload)
    except httpx.RequestError:
        raise HTTPException(status_code=502, detail="Core service unavailable")

    if response.is_error:
        try:
            detail = response.json().get("detail", "Coding question request failed")
        except ValueError:
            detail = "Coding question request failed"
        raise HTTPException(status_code=response.status_code, detail=detail)

    if response.status_code == 204:
        return Response(status_code=204)
    return response.json()

# Reference: Learned how to ask the login service who is signed in from the HTTPX docs (https://www.python-httpx.org/async/)
# Reference: Learned how to send back 401/403 errors from the FastAPI docs (https://fastapi.tiangolo.com/tutorial/handling-errors/)
# Reference: Copied the cookie-passing idea from the progression route in this file
async def get_signed_in_user(cookie: str) -> dict:  # Asks the login service who owns this login cookie.
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(f"{LOGIN_SERVICE_URL}/api/me", headers={"Cookie": cookie})
    except httpx.RequestError:
        raise HTTPException(status_code=502, detail="Login service unavailable")

    if response.is_error:
        raise HTTPException(status_code=401, detail="Sign in as an administrator to manage questions.")
    try:
        return response.json()
    except ValueError:
        raise HTTPException(status_code=502, detail="Login service returned an invalid user response")


async def require_admin(request: Request):  # Stops anyone who is not an administrator from changing questions.
    cookie = request.headers.get("cookie")
    if not cookie:
        raise HTTPException(status_code=401, detail="Sign in as an administrator to manage questions.")

    user = await get_signed_in_user(cookie)
    if not isinstance(user, dict) or user.get("role") != "Admin":
        raise HTTPException(status_code=403, detail="Only administrators can manage questions.")


@app.get("/api/coding-questions")
async def list_questions():
    return await forward_to_core("GET", "/coding-questions")


# Declared before /api/coding-questions/{question_id} so "progression" is not read as a question ID.
@app.get("/api/coding-questions/progression")
async def get_progression(request: Request):
    # Load progress through the login service so the browser cannot choose completed IDs.
    cookie = request.headers.get("cookie")
    if not cookie:
        raise HTTPException(status_code=401, detail="Sign in to view challenge progression.")

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            progress_response = await client.get(
                f"{LOGIN_SERVICE_URL}/api/minigame-progress",
                headers={"Cookie": cookie},
            )
    except httpx.RequestError:
        raise HTTPException(status_code=502, detail="Login service unavailable")

    try:
        progress_body = progress_response.json()
    except ValueError:
        raise HTTPException(
            status_code=502,
            detail="Login service returned an invalid progress response",
        )

    if progress_response.is_error:
        detail = (
            progress_body.get("detail", "Could not load minigame progress")
            if isinstance(progress_body, dict)
            else "Could not load minigame progress"
        )
        raise HTTPException(status_code=progress_response.status_code, detail=detail)

    completed_ids = (
        progress_body.get("completed_minigame_ids")
        if isinstance(progress_body, dict)
        else None
    )
    if not isinstance(completed_ids, list) or not all(
        isinstance(challenge_id, str) for challenge_id in completed_ids
    ):
        raise HTTPException(
            status_code=502,
            detail="Login service returned invalid minigame progress",
        )

    query = urlencode({"completed": completed_ids}, doseq=True)
    return await forward_to_core(
        "GET",
        f"/coding-questions/progression?{query}",
    )


@app.get("/api/coding-questions/{question_id}")
async def get_question(question_id: int):
    return await forward_to_core("GET", f"/coding-questions/{question_id}")


@app.post("/api/coding-questions", status_code=201)
async def create_question(new_question: CodingQuestionCreate, request: Request):
    await require_admin(request)
    return await forward_to_core("POST", "/coding-questions", new_question.model_dump())


@app.patch("/api/coding-questions/{question_id}")
async def update_question(question_id: int, changes: CodingQuestionUpdate, request: Request):
    await require_admin(request)
    return await forward_to_core("PATCH", f"/coding-questions/{question_id}", changes.model_dump(exclude_unset=True))


@app.delete("/api/coding-questions/{question_id}", status_code=204)
async def delete_question(question_id: int, request: Request):
    await require_admin(request)
    return await forward_to_core("DELETE", f"/coding-questions/{question_id}")

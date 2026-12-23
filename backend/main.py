"""Cloud Run entry point for the Interview Lab Gemini interviewer."""
from datetime import datetime, timedelta, timezone
import json
import logging
import os

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from firebase_admin import auth, initialize_app
from firebase_admin.exceptions import FirebaseError
from google import genai
from google.cloud import firestore
from google.genai import types
from starlette.concurrency import run_in_threadpool

from interviewer import (
    InvalidTurn, LimitReached, MAX_BODY_BYTES, model_input, parse_reply,
    parse_turn, reserve_counts,
)


def bounded_limit(name, default, upper):
    value = int(os.environ.get(name, default))
    if not 1 <= value <= upper:
        raise ValueError(f"{name} must be in 1..{upper}")
    return value


PROJECT = os.environ["GOOGLE_CLOUD_PROJECT"]
LOCATION = os.environ.get("VERTEX_LOCATION", "global")
MODEL = os.environ["GEMINI_MODEL"]
ORIGIN = os.environ["ALLOWED_ORIGIN"].rstrip("/")
USER_LIMIT = bounded_limit("USER_DAILY_TURNS", 20, 40)
TOTAL_LIMIT = bounded_limit("TOTAL_DAILY_TURNS", 100, 1500)
PILOT_UIDS = {uid.strip() for uid in os.environ.get("MOCK_ALLOWED_UIDS", "").split("|") if uid.strip()}
if not PILOT_UIDS:
    raise ValueError("Configure MOCK_ALLOWED_UIDS before starting the pilot.")

initialize_app(options={"projectId": PROJECT})
db = firestore.Client(project=PROJECT)
client = genai.Client(vertexai=True, project=PROJECT, location=LOCATION, http_options=types.HttpOptions(
    api_version="v1", timeout=20_000, retry_options=types.HttpRetryOptions(attempts=1),
))

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(CORSMiddleware, allow_origins=[ORIGIN], allow_methods=["POST"],
                   allow_headers=["Authorization", "Content-Type"], max_age=300)
logger = logging.getLogger(__name__)


@app.get("/healthz")
def health():
    return {"ok": True}


def verify_user(header):
    scheme, _, token = header.partition(" ")
    if scheme.lower() != "bearer" or not token or len(token) > 8192:
        raise HTTPException(401, "Sign in to use the Gemini interviewer.")
    try:
        claims = auth.verify_id_token(token, check_revoked=True)
    except (auth.InvalidIdTokenError, auth.ExpiredIdTokenError, auth.RevokedIdTokenError, auth.UserDisabledError, auth.UserNotFoundError, ValueError):
        raise HTTPException(401, "Your sign-in is no longer valid. Sign in again.") from None
    except FirebaseError:
        raise HTTPException(503, "Sign-in verification is temporarily unavailable.") from None
    uid = claims["uid"]
    if claims.get("email_verified") is not True or uid not in PILOT_UIDS:
        raise HTTPException(403, "This mock is available to verified accounts with access to the pilot.")
    return uid


@firestore.transactional
def _reserve(transaction, user_ref, total_ref, expires):
    user = user_ref.get(transaction=transaction).to_dict() or {}
    total = total_ref.get(transaction=transaction).to_dict() or {}
    next_user, next_total = reserve_counts(user.get("count", 0), total.get("count", 0), USER_LIMIT, TOTAL_LIMIT)
    transaction.set(user_ref, {"count": next_user, "expireAt": expires})
    transaction.set(total_ref, {"count": next_total, "expireAt": expires})
    return USER_LIMIT - next_user


def reserve_turn(uid):
    now = datetime.now(timezone.utc)
    day = now.date().isoformat()
    counters = db.collection("interview_quota")
    return _reserve(db.transaction(), counters.document(f"{day}:user:{uid}"),
                    counters.document(f"{day}:global"), now + timedelta(days=3))


def ask_gemini(turn):
    system, content = model_input(turn)
    config = types.GenerateContentConfig(
        system_instruction=system, temperature=0.35, max_output_tokens=448,
        response_mime_type="application/json",
        response_schema={"type": "OBJECT", "properties": {"reply": {"type": "STRING"}}, "required": ["reply"]},
    )
    response = client.models.generate_content(model=MODEL, contents=content, config=config)
    return parse_reply(response.text)


@app.post("/v1/interview/turn")
async def interview(request: Request):
    origin = request.headers.get("origin")
    if origin and origin != ORIGIN:
        raise HTTPException(403, "This site is not authorized to use the interviewer.")
    if request.headers.get("content-type", "").split(";", 1)[0] != "application/json":
        raise HTTPException(415, "Use JSON for interview turns.")
    uid = await run_in_threadpool(verify_user, request.headers.get("authorization", ""))
    raw = bytearray()
    async for block in request.stream():
        if len(block) + len(raw) > MAX_BODY_BYTES:
            raise HTTPException(413, "The interview request is too long.")
        raw.extend(block)
    try:
        turn = parse_turn(json.loads(raw))
    except (InvalidTurn, ValueError, RecursionError):
        raise HTTPException(400, "Use a supported track and a short question or answer.") from None
    try:
        remaining = await run_in_threadpool(reserve_turn, uid)
    except LimitReached:
        raise HTTPException(429, "Today's AI turn limit was reached. Limits reset at midnight UTC.") from None
    except Exception as exc:
        logger.warning("Quota reservation failed (%s)", type(exc).__name__)
        raise HTTPException(503, "Could not reserve an AI turn. Try again shortly.") from None
    try:
        reply = await run_in_threadpool(ask_gemini, turn)
    except Exception as exc:
        logger.warning("Interviewer reply failed (%s)", type(exc).__name__)
        raise HTTPException(502, "Gemini couldn't reply just now. You can retry; the previous request used one turn.") from None
    return JSONResponse({"reply": reply, "turnsRemaining": remaining}, headers={"Cache-Control": "no-store"})

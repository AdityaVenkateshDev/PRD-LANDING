import os
import re
import json
import html
import time
from collections import defaultdict
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, field_validator
from starlette.middleware.base import BaseHTTPMiddleware
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

# ──────────────────────────────────────────────
# App
# ──────────────────────────────────────────────
app = FastAPI()


# ──────────────────────────────────────────────
# Security Headers Middleware (Task 1)
# ──────────────────────────────────────────────
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        return response

app.add_middleware(SecurityHeadersMiddleware)


# ──────────────────────────────────────────────
# CORS — Tightened (Task 4)
# ──────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


# ──────────────────────────────────────────────
# Rate Limiter — In-memory, per IP (Task 5)
# ──────────────────────────────────────────────
class RateLimiter:
    """Simple in-memory sliding-window rate limiter. No extra dependencies."""

    def __init__(self, max_requests: int = 10, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._requests: dict[str, list[float]] = defaultdict(list)

    def is_allowed(self, key: str) -> bool:
        now = time.time()
        window_start = now - self.window_seconds
        # Remove expired timestamps
        self._requests[key] = [t for t in self._requests[key] if t > window_start]
        if len(self._requests[key]) >= self.max_requests:
            return False
        self._requests[key].append(now)
        return True

rate_limiter = RateLimiter(max_requests=10, window_seconds=60)


# ──────────────────────────────────────────────
# Request Size Limit Middleware (Task 5)
# ──────────────────────────────────────────────
MAX_BODY_SIZE = 50 * 1024  # 50 KB

class RequestSizeLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > MAX_BODY_SIZE:
            return JSONResponse(
                status_code=413,
                content={"detail": "Request body too large. Maximum size is 50KB."},
            )
        return await call_next(request)

app.add_middleware(RequestSizeLimitMiddleware)


# ──────────────────────────────────────────────
# Gemini Client (Task 3 — key from env only)
# ──────────────────────────────────────────────
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    print("WARNING: GEMINI_API_KEY not found in environment variables.")

client = genai.Client(api_key=api_key)


# ──────────────────────────────────────────────
# Allowed audiences whitelist (Task 2)
# ──────────────────────────────────────────────
ALLOWED_AUDIENCES = {"Manager", "Coworker", "Client", "Friend", "Professor", "Other"}


# ──────────────────────────────────────────────
# Input Validation — Pydantic Models (Task 2)
# ──────────────────────────────────────────────
def sanitize_text(text: str) -> str:
    """Strip HTML tags and escape special characters."""
    text = re.sub(r"<[^>]+>", "", text)       # Remove HTML tags
    text = html.escape(text)                   # Escape remaining special chars
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", text)  # Remove control chars
    return text.strip()


class AnalyzeRequest(BaseModel):
    message: str
    audience: str

    @field_validator("message")
    @classmethod
    def validate_message(cls, v: str) -> str:
        v = v.strip()
        if len(v) == 0:
            raise ValueError("Message cannot be empty.")
        if len(v) > 5000:
            raise ValueError("Message must be 5000 characters or fewer.")
        return sanitize_text(v)

    @field_validator("audience")
    @classmethod
    def validate_audience(cls, v: str) -> str:
        if v not in ALLOWED_AUDIENCES:
            raise ValueError(f"Invalid audience. Must be one of: {', '.join(sorted(ALLOWED_AUDIENCES))}")
        return v


class Alternative(BaseModel):
    tone: str
    text: str

class Trait(BaseModel):
    label: str
    value: int
    color: str

class AnalyzeResponse(BaseModel):
    score: int
    traits: list[Trait]
    prediction: str
    alternatives: list[Alternative]


# ──────────────────────────────────────────────
# API Endpoint
# ──────────────────────────────────────────────
@app.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze_message(req: AnalyzeRequest, request: Request):
    # --- Rate Limiting (Task 5) ---
    client_ip = request.client.host if request.client else "unknown"
    if not rate_limiter.is_allowed(client_ip):
        raise HTTPException(
            status_code=429,
            detail="Too many requests. Please wait a minute before trying again.",
        )

    try:
        system_instruction = (
            "You are an expert communication coach and perception-aware tone analyzer. "
            "The user will provide a message they are drafting and the intended audience (e.g., Manager, Coworker, Friend, Client). "
            "Analyze how the specific audience will perceive this exact message. "
            "Provide your analysis strictly matching the requested JSON schema. "
            "score: 0-100 overall tone appropriateness for this audience (integer). "
            "traits: Exactly 3 traits (e.g. 'Professional', 'Direct', 'Friendly', 'Polite', etc.) scored 0-100, with an appropriate hex color for each (e.g. '#3b82f6', '#8b5cf6', '#f59e0b'). "
            "prediction: A one-line quote describing the likely reaction from the recipient (e.g. 'Feels slightly demanding'). "
            "alternatives: 3 rewritten versions of the message tailored to different tones."
        )
        
        prompt = f"Draft Message: {req.message}\nAudience: {req.audience}"

        response = client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=AnalyzeResponse,
                temperature=0.7
            )
        )

        parsed_json = json.loads(response.text)
        return parsed_json
    except HTTPException:
        raise  # Re-raise rate limit errors as-is
    except Exception:
        # Task 1: Never leak internal details to the client
        raise HTTPException(status_code=500, detail="Analysis failed. Please try again later.")

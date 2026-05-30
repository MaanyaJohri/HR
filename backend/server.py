from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, status, Header
from fastapi.responses import JSONResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, timezone, timedelta
from bson import ObjectId
import os
import logging
import bcrypt
import jwt
import secrets
from twilio.rest import Client as TwilioClient
from twilio.twiml.voice_response import VoiceResponse, Gather
from twilio.base.exceptions import TwilioRestException
from emergentintegrations.llm.chat import LlmChat, UserMessage

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

JWT_ALGORITHM = "HS256"
JWT_SECRET = os.environ.get("JWT_SECRET")
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@talentscraper.com")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "admin123")

TWILIO_ACCOUNT_SID = os.environ.get("TWILIO_ACCOUNT_SID")
TWILIO_AUTH_TOKEN = os.environ.get("TWILIO_AUTH_TOKEN")
TWILIO_PHONE_NUMBER = os.environ.get("TWILIO_PHONE_NUMBER")
BACKEND_BASE_URL = os.environ.get("BACKEND_BASE_URL", "http://localhost:8001")
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

twilio_client = TwilioClient(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN) if TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN else None

app = FastAPI()
api_router = APIRouter(prefix="/api")

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(minutes=60), "type": "access"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str

class LoginRequest(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str

class SearchQueryCreate(BaseModel):
    job_title: str
    location: str
    websites: List[str]
    keywords: Optional[str] = None

class SearchQueryResponse(BaseModel):
    id: str
    job_title: str
    location: str
    websites: List[str]
    keywords: Optional[str]
    status: str
    created_at: str
    user_id: str

class CandidateResponse(BaseModel):
    id: str
    name: str
    email: Optional[str]
    phone: Optional[str]
    location: Optional[str]
    current_position: Optional[str]
    company: Optional[str]
    source_website: str
    profile_url: Optional[str]
    skills: Optional[List[str]]
    search_query_id: str
    created_at: str

class CallRequest(BaseModel):
    candidate_id: str

class CallResponse(BaseModel):
    id: str
    call_sid: str
    candidate_id: str
    status: str
    created_at: str

@api_router.post("/auth/register", response_model=UserResponse)
async def register(req: RegisterRequest, response: Response):
    email = req.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed = hash_password(req.password)
    user_doc = {
        "email": email,
        "password_hash": hashed,
        "name": req.name,
        "role": "user",
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    return UserResponse(id=user_id, email=email, name=req.name, role="user")

@api_router.post("/auth/login", response_model=UserResponse)
async def login(req: LoginRequest, response: Response, request: Request):
    email = req.email.lower()
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"
    
    lockout = await db.login_attempts.find_one({"identifier": identifier})
    if lockout and lockout.get("failed_attempts", 0) >= 5:
        lockout_until = lockout.get("locked_until")
        if lockout_until and lockout_until > datetime.now(timezone.utc):
            raise HTTPException(status_code=429, detail="Too many failed attempts. Try again later.")
    
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(req.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {
                "$inc": {"failed_attempts": 1},
                "$set": {
                    "last_attempt": datetime.now(timezone.utc),
                    "locked_until": datetime.now(timezone.utc) + timedelta(minutes=15)
                }
            },
            upsert=True
        )
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    await db.login_attempts.delete_one({"identifier": identifier})
    
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    return UserResponse(id=user_id, email=email, name=user["name"], role=user["role"])

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie(key="access_token", path="/")
    response.delete_cookie(key="refresh_token", path="/")
    return {"message": "Logged out"}

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(request: Request):
    user = await get_current_user(request)
    return UserResponse(id=user["_id"], email=user["email"], name=user["name"], role=user["role"])

@api_router.post("/search", response_model=SearchQueryResponse)
async def create_search(req: SearchQueryCreate, request: Request):
    user = await get_current_user(request)
    
    search_doc = {
        "job_title": req.job_title,
        "location": req.location,
        "websites": req.websites,
        "keywords": req.keywords,
        "status": "pending",
        "user_id": user["_id"],
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.search_queries.insert_one(search_doc)
    
    return SearchQueryResponse(
        id=str(result.inserted_id),
        job_title=req.job_title,
        location=req.location,
        websites=req.websites,
        keywords=req.keywords,
        status="pending",
        created_at=search_doc["created_at"].isoformat(),
        user_id=user["_id"]
    )

@api_router.get("/search", response_model=List[SearchQueryResponse])
async def list_searches(request: Request):
    user = await get_current_user(request)
    searches = await db.search_queries.find({"user_id": user["_id"]}).sort("created_at", -1).to_list(100)
    
    return [
        SearchQueryResponse(
            id=str(s["_id"]),
            job_title=s["job_title"],
            location=s["location"],
            websites=s["websites"],
            keywords=s.get("keywords"),
            status=s["status"],
            created_at=s["created_at"].isoformat(),
            user_id=s["user_id"]
        )
        for s in searches
    ]

@api_router.post("/scrape/start/{search_id}")
async def start_scraping(search_id: str, request: Request):
    user = await get_current_user(request)
    
    search = await db.search_queries.find_one({"_id": ObjectId(search_id), "user_id": user["_id"]})
    if not search:
        raise HTTPException(status_code=404, detail="Search query not found")
    
    await db.search_queries.update_one({"_id": ObjectId(search_id)}, {"$set": {"status": "scraping"}})
    
    from scraper import scrape_candidates
    candidates = await scrape_candidates(search["job_title"], search["location"], search["websites"], search.get("keywords"))
    
    for candidate in candidates:
        candidate_doc = {
            **candidate,
            "search_query_id": search_id,
            "created_at": datetime.now(timezone.utc)
        }
        await db.candidates.insert_one(candidate_doc)
    
    await db.search_queries.update_one({"_id": ObjectId(search_id)}, {"$set": {"status": "completed"}})
    
    return {"message": f"Scraped {len(candidates)} candidates", "count": len(candidates)}

@api_router.get("/candidates", response_model=List[CandidateResponse])
async def list_candidates(request: Request, search_id: Optional[str] = None):
    user = await get_current_user(request)
    
    query = {}
    if search_id:
        query["search_query_id"] = search_id
    
    user_searches = await db.search_queries.find({"user_id": user["_id"]}).to_list(1000)
    user_search_ids = [str(s["_id"]) for s in user_searches]
    
    if user_search_ids:
        query["search_query_id"] = {"$in": user_search_ids}
    else:
        return []
    
    candidates = await db.candidates.find(query).sort("created_at", -1).to_list(100)
    
    return [
        CandidateResponse(
            id=str(c["_id"]),
            name=c["name"],
            email=c.get("email"),
            phone=c.get("phone"),
            location=c.get("location"),
            current_position=c.get("current_position"),
            company=c.get("company"),
            source_website=c["source_website"],
            profile_url=c.get("profile_url"),
            skills=c.get("skills", []),
            search_query_id=c["search_query_id"],
            created_at=c["created_at"].isoformat()
        )
        for c in candidates
    ]

@api_router.get("/candidates/{candidate_id}", response_model=CandidateResponse)
async def get_candidate(candidate_id: str, request: Request):
    user = await get_current_user(request)
    
    candidate = await db.candidates.find_one({"_id": ObjectId(candidate_id)})
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    return CandidateResponse(
        id=str(candidate["_id"]),
        name=candidate["name"],
        email=candidate.get("email"),
        phone=candidate.get("phone"),
        location=candidate.get("location"),
        current_position=candidate.get("current_position"),
        company=candidate.get("company"),
        source_website=candidate["source_website"],
        profile_url=candidate.get("profile_url"),
        skills=candidate.get("skills", []),
        search_query_id=candidate["search_query_id"],
        created_at=candidate["created_at"].isoformat()
    )

@api_router.post("/calls", response_model=CallResponse)
async def create_call(req: CallRequest, request: Request):
    user = await get_current_user(request)
    
    if not twilio_client:
        raise HTTPException(status_code=503, detail="Twilio not configured")
    
    candidate = await db.candidates.find_one({"_id": ObjectId(req.candidate_id)})
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    if not candidate.get("phone"):
        raise HTTPException(status_code=400, detail="Candidate has no phone number")
    
    to_number = candidate["phone"]
    from_number = TWILIO_PHONE_NUMBER
    
    twiml_url = f"{BACKEND_BASE_URL}/api/twilio/voice?candidate_id={req.candidate_id}"
    status_callback_url = f"{BACKEND_BASE_URL}/api/twilio/status"
    
    try:
        call = twilio_client.calls.create(
            to=to_number,
            from_=from_number,
            url=twiml_url,
            status_callback=status_callback_url,
            status_callback_event=["initiated", "ringing", "answered", "completed"],
        )
    except TwilioRestException as exc:
        raise HTTPException(status_code=502, detail=str(exc))
    
    call_doc = {
        "candidate_id": req.candidate_id,
        "call_sid": call.sid,
        "to": to_number,
        "from": from_number,
        "twilio_status": call.status,
        "user_id": user["_id"],
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.calls.insert_one(call_doc)
    
    return CallResponse(
        id=str(result.inserted_id),
        call_sid=call.sid,
        candidate_id=req.candidate_id,
        status=call.status,
        created_at=call_doc["created_at"].isoformat()
    )

@api_router.get("/calls", response_model=List[CallResponse])
async def list_calls(request: Request):
    user = await get_current_user(request)
    
    calls = await db.calls.find({"user_id": user["_id"]}).sort("created_at", -1).to_list(100)
    
    return [
        CallResponse(
            id=str(c["_id"]),
            call_sid=c["call_sid"],
            candidate_id=c["candidate_id"],
            status=c["twilio_status"],
            created_at=c["created_at"].isoformat()
        )
        for c in calls
    ]

@api_router.post("/twilio/voice")
async def twilio_voice(request: Request):
    form = await request.form()
    call_sid = form.get("CallSid")
    candidate_id = request.query_params.get("candidate_id")
    
    vr = VoiceResponse()
    
    if candidate_id:
        candidate = await db.candidates.find_one({"_id": ObjectId(candidate_id)})
        if candidate:
            gather = Gather(
                action=f"{BACKEND_BASE_URL}/api/twilio/gather?candidate_id={candidate_id}",
                num_digits=1,
                timeout=5,
                method="POST",
            )
            gather.say(
                f"Hello {candidate['name']}, this is a recruiting call regarding the {candidate.get('current_position', 'position')} role. "
                "If you are interested in scheduling an interview, press 1. "
                "To decline, press 2. "
                "To speak with a recruiter, press 3."
            )
            vr.append(gather)
    
    vr.say("We did not receive a response. Goodbye.")
    
    twiml = str(vr)
    return Response(content=twiml, media_type="application/xml")

@api_router.post("/twilio/gather")
async def twilio_gather(request: Request):
    form = await request.form()
    digit = form.get("Digits")
    call_sid = form.get("CallSid")
    candidate_id = request.query_params.get("candidate_id")
    
    vr = VoiceResponse()
    
    if digit == "1":
        vr.say("Great! We will send you an email with interview details. Thank you.")
        if candidate_id:
            await db.candidates.update_one(
                {"_id": ObjectId(candidate_id)},
                {"$set": {"interview_interest": "interested", "updated_at": datetime.now(timezone.utc)}}
            )
    elif digit == "2":
        vr.say("Thank you for your time. We will update our records.")
        if candidate_id:
            await db.candidates.update_one(
                {"_id": ObjectId(candidate_id)},
                {"$set": {"interview_interest": "declined", "updated_at": datetime.now(timezone.utc)}}
            )
    elif digit == "3":
        vr.say("Please hold while we connect you to a recruiter. Thank you.")
        if candidate_id:
            await db.candidates.update_one(
                {"_id": ObjectId(candidate_id)},
                {"$set": {"interview_interest": "wants_recruiter", "updated_at": datetime.now(timezone.utc)}}
            )
    else:
        vr.say("Invalid input. Goodbye.")
    
    twiml = str(vr)
    return Response(content=twiml, media_type="application/xml")

@api_router.post("/twilio/status")
async def twilio_status(request: Request):
    form = await request.form()
    call_sid = form.get("CallSid")
    call_status = form.get("CallStatus")
    
    if call_sid:
        await db.calls.update_one(
            {"call_sid": call_sid},
            {"$set": {"twilio_status": call_status, "updated_at": datetime.now(timezone.utc)}}
        )
    
    return JSONResponse({"status": "ok"})

@api_router.get("/stats")
async def get_stats(request: Request):
    user = await get_current_user(request)
    
    user_searches = await db.search_queries.find({"user_id": user["_id"]}).to_list(1000)
    user_search_ids = [str(s["_id"]) for s in user_searches]
    
    total_candidates = await db.candidates.count_documents({"search_query_id": {"$in": user_search_ids}}) if user_search_ids else 0
    total_calls = await db.calls.count_documents({"user_id": user["_id"]})
    total_searches = len(user_searches)
    
    interested_count = await db.candidates.count_documents({"search_query_id": {"$in": user_search_ids}, "interview_interest": "interested"}) if user_search_ids else 0
    
    return {
        "total_candidates": total_candidates,
        "total_calls": total_calls,
        "total_searches": total_searches,
        "interested_candidates": interested_count
    }

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[os.environ.get("FRONTEND_URL", "*")],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    await db.users.create_index("email", unique=True)
    await db.search_queries.create_index("user_id")
    await db.candidates.create_index("search_query_id")
    await db.calls.create_index("call_sid")
    await db.calls.create_index("user_id")
    
    admin_email = ADMIN_EMAIL.lower()
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        hashed = hash_password(ADMIN_PASSWORD)
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hashed,
            "name": "Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc)
        })
        logger.info(f"Admin user created: {admin_email}")
    elif not verify_password(ADMIN_PASSWORD, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(ADMIN_PASSWORD)}}
        )
        logger.info(f"Admin password updated for: {admin_email}")
    
    os.makedirs("/app/memory", exist_ok=True)
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write("# Test Credentials\n\n")
        f.write("## Admin Account\n")
        f.write(f"- Email: {admin_email}\n")
        f.write(f"- Password: {ADMIN_PASSWORD}\n")
        f.write(f"- Role: admin\n\n")
        f.write("## Endpoints\n")
        f.write("- POST /api/auth/register\n")
        f.write("- POST /api/auth/login\n")
        f.write("- POST /api/auth/logout\n")
        f.write("- GET /api/auth/me\n")

@app.on_event("shutdown")
async def shutdown_event():
    client.close()
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://talent-scraper-1.preview.emergentagent.com").rstrip("/")
ADMIN_EMAIL = "admin@talentscraper.com"
ADMIN_PASSWORD = "admin123"


@pytest.fixture(scope="module")
def admin_session():
    s = requests.Session()
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"admin login failed: {r.status_code} {r.text}"
    return s


# Auth tests
def test_login_admin():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200
    data = r.json()
    assert data["email"] == ADMIN_EMAIL
    assert data["role"] == "admin"
    assert "access_token" in r.cookies


def test_login_invalid():
    r = requests.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"})
    assert r.status_code == 401


def test_register_and_me():
    email = f"test_{int(time.time())}@example.com"
    s = requests.Session()
    r = s.post(f"{BASE_URL}/api/auth/register", json={"email": email, "password": "Pass1234!", "name": "Test User"})
    assert r.status_code == 200, r.text
    assert r.json()["email"] == email
    me = s.get(f"{BASE_URL}/api/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == email


def test_register_duplicate():
    s = requests.Session()
    r = s.post(f"{BASE_URL}/api/auth/register", json={"email": ADMIN_EMAIL, "password": "x", "name": "X"})
    assert r.status_code == 400


def test_me_unauth():
    r = requests.get(f"{BASE_URL}/api/auth/me")
    assert r.status_code == 401


# Search + scrape + candidates flow
def test_full_flow(admin_session):
    r = admin_session.post(f"{BASE_URL}/api/search", json={
        "job_title": "Software Engineer",
        "location": "Bangalore",
        "websites": ["LinkedIn", "Indeed"],
        "keywords": "python"
    })
    assert r.status_code == 200, r.text
    search = r.json()
    sid = search["id"]
    assert search["status"] == "pending"

    # list searches
    r = admin_session.get(f"{BASE_URL}/api/search")
    assert r.status_code == 200
    assert any(s["id"] == sid for s in r.json())

    # start scrape
    r = admin_session.post(f"{BASE_URL}/api/scrape/start/{sid}")
    assert r.status_code == 200, r.text
    assert r.json()["count"] > 0

    # list candidates
    r = admin_session.get(f"{BASE_URL}/api/candidates", params={"search_id": sid})
    assert r.status_code == 200
    cands = r.json()
    assert len(cands) > 0
    cid = cands[0]["id"]

    # get single candidate
    r = admin_session.get(f"{BASE_URL}/api/candidates/{cid}")
    assert r.status_code == 200
    assert r.json()["id"] == cid


def test_stats(admin_session):
    r = admin_session.get(f"{BASE_URL}/api/stats")
    assert r.status_code == 200
    d = r.json()
    for k in ["total_candidates", "total_calls", "total_searches", "interested_candidates"]:
        assert k in d


def test_calls_list(admin_session):
    r = admin_session.get(f"{BASE_URL}/api/calls")
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_call_create_no_twilio(admin_session):
    # candidate id will be looked up, twilio creds are placeholder so should get 503 or 502
    # get a candidate first
    r = admin_session.get(f"{BASE_URL}/api/candidates")
    cands = r.json()
    if not cands:
        pytest.skip("no candidates")
    r = admin_session.post(f"{BASE_URL}/api/calls", json={"candidate_id": cands[0]["id"]})
    # Twilio creds are fake string -> will instantiate client but call.create will fail
    assert r.status_code in (502, 503, 400), f"unexpected {r.status_code} {r.text}"


def test_logout(admin_session):
    s = requests.Session()
    s.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    r = s.post(f"{BASE_URL}/api/auth/logout")
    assert r.status_code == 200
    r = s.get(f"{BASE_URL}/api/auth/me")
    assert r.status_code == 401

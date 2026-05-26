# TalentScout AI - Candidate Sourcing & Interview Scheduling Platform

## Overview

TalentScout AI is a full-stack recruitment platform that automates candidate sourcing from multiple job websites (LinkedIn, Indeed, Glassdoor, JobHai) and uses AI-powered voice calls to screen and schedule interviews.

## Features

✅ **Smart Search**: Define criteria and scrape candidates from multiple job platforms
✅ **AI Calling**: Automated voice calls powered by Twilio and GPT-5.2 for candidate screening
✅ **Candidate Profiles**: View detailed profiles with skills, experience, and contact info
✅ **Call Tracking**: Monitor all calls, track responses, and manage interview scheduling
✅ **Dashboard**: Overview of candidates, calls, searches, and interested candidates
✅ **Authentication**: Secure JWT-based auth with login/registration

## Tech Stack

### Backend
- FastAPI
- MongoDB (Motor async driver)
- Twilio Programmable Voice
- OpenAI GPT-5.2 (via Emergent LLM key)
- JWT authentication with bcrypt

### Frontend
- React 19
- Tailwind CSS
- Phosphor Icons
- Shadcn/UI components
- Axios for API calls

### Design
- Swiss/High-Contrast archetype
- International Klein Blue (#002FA7) primary color
- Cabinet Grotesk for headings
- IBM Plex Sans for body text
- Grid borders layout with sharp corners

## Setup Instructions

### 1. Environment Configuration

The backend `.env` file needs Twilio credentials to enable voice calling:

```bash
# /app/backend/.env
TWILIO_ACCOUNT_SID="your_twilio_account_sid_here"
TWILIO_AUTH_TOKEN="your_twilio_auth_token_here"
TWILIO_PHONE_NUMBER="+15551234567"
```

**To get Twilio credentials:**
1. Sign up at https://www.twilio.com/
2. Get your Account SID and Auth Token from the Twilio Console
3. Purchase a phone number with voice capability
4. Update the `.env` file with these credentials

**Note**: The app currently uses mock scraping. To implement real scraping, update `/app/backend/scraper.py` with actual web scraping logic using Selenium/BeautifulSoup.

### 2. Admin Credentials

Default admin account:
- Email: `admin@talentscraper.com`
- Password: `admin123`

### 3. API Endpoints

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

#### Search
- `POST /api/search` - Create search query
- `GET /api/search` - List all searches

#### Candidates
- `GET /api/candidates` - List all candidates
- `GET /api/candidates/{id}` - Get candidate details
- `POST /api/scrape/start/{search_id}` - Start scraping

#### Calls
- `POST /api/calls` - Initiate call to candidate
- `GET /api/calls` - List all calls

#### Stats
- `GET /api/stats` - Get dashboard statistics

## Key Integrations

### Twilio Voice Calling
The platform uses Twilio Programmable Voice to:
- Make outbound calls to candidates
- Play AI-generated greetings
- Gather keypad input for interview interest
- Track call status (queued, ringing, in-progress, completed)

### OpenAI GPT-5.2
Uses Emergent LLM key for:
- Generating conversation scripts
- Future: Real-time AI conversation during calls

## Usage Flow

1. **Login/Register** → Create account or use admin credentials
2. **Create Search** → Define job title, location, keywords, and websites
3. **View Candidates** → Browse scraped candidates with filters
4. **Initiate Calls** → Click "Call" button to start AI-powered screening
5. **Track Progress** → Monitor call status and candidate responses
6. **Dashboard** → View overall recruitment metrics

## Current Limitations

1. **Scraping**: Currently uses mock data. Real scraping requires:
   - Legal compliance with website ToS
   - Proper rate limiting
   - Selenium/browser automation for dynamic content

2. **Twilio**: Requires valid credentials and purchased phone number

3. **AI Calling**: Basic IVR menu implemented. Advanced conversational AI can be added using Twilio Media Streams + OpenAI Realtime API

## Design Principles

Following Swiss/High-Contrast archetype:
- Stark white background with International Klein Blue accents
- Grid borders for structural clarity
- No drop shadows, sharp corners
- Dense data display with 1px borders
- High contrast for readability
- Phosphor icons for professional look

## Next Steps

**To make this production-ready:**
1. Configure Twilio credentials
2. Implement real web scraping (respecting legal constraints)
3. Add webhook security (validate Twilio signatures)
4. Set up HTTPS for webhooks
5. Implement call recording (with legal compliance)
6. Add advanced AI conversation features
7. Enhance candidate matching algorithms

## Support

For issues or questions, check:
- Backend logs: `/var/log/supervisor/backend.err.log`
- Frontend logs: `/var/log/supervisor/frontend.err.log`
- Test credentials: `/app/memory/test_credentials.md`

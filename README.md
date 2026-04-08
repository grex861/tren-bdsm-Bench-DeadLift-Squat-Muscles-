# TREN — AI Fitness Trainer 🏋️

**Bench · Deadlift · Squat · Muscles**

A full-stack web application featuring an AI-powered fitness trainer chatbot, nutrition calculator, and comprehensive progress tracking.

## Features

- 💬 **AI Fitness Coach** — Chat with an AI trainer powered by LLM technology (supports OpenAI, DashScope, or any compatible provider)
- 🍽️ **Nutrition Calculator** — Calculate your BMR, TDEE, and daily macros based on your body metrics and goals (cut/bulk/maintain)
- 📊 **Profile & Progress Tracking** — Log body measurements (weight, body fat, chest, waist, biceps, etc.) and visualize progress with interactive charts
- 🔐 **User Accounts** — Registration and authentication with JWT tokens
- 💾 **SQLite Database** — Persistent storage for user data and metrics history

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vanilla JS, Bootstrap 5, Chart.js |
| Backend | Node.js, Express.js, OpenAI SDK |
| Database | SQLite3 |
| Auth | JWT + bcrypt |
| AI/LLM | OpenAI-compatible API (GPT, Qwen, etc.) |

## Getting Started

### Prerequisites

- Node.js >= 18
- npm >= 9

### Installation

```bash
# Install backend dependencies
cd backend
npm install

# Create .env file
cp backend/.env.example backend/.env
```

### Configure AI (Optional but Recommended)

Edit `backend/.env` to enable AI-powered chat responses:

```env
# Option 1: OpenAI API
OPENAI_API_KEY=your-api-key-here
OPENAI_API_MODEL=gpt-3.5-turbo

# Option 2: Any OpenAI-compatible provider (e.g., DashScope, local models)
LLM_API_KEY=your-api-key
LLM_API_BASE_URL=http://localhost:8000/v1
LLM_API_MODEL=qwen-7b
```

**Note:** Without an API key, the chat will use intelligent fallback responses based on fitness keywords.

### Running the App

```bash
# Start the backend server
cd backend
npm start

# The frontend is served automatically
# Open your browser to: http://localhost:5000
```

## Features Overview

### 1. Profile Management
- **View/Edit Profile:** Update your height, weight, age, and gender
- **Log Body Metrics:** Track weight, body fat %, chest, waist, hips, biceps, thighs
- **Progress Charts:** Visualize changes over time with interactive Chart.js graphs
- **Metrics History:** View all logged measurements with timestamps

### 2. AI Fitness Chat
- **Smart Responses:** AI-powered answers to your fitness questions
- **Conversation Context:** Remembers recent messages for coherent conversations
- **Multilingual:** Responds in English, Russian, and other languages
- **Fallback Mode:** Works without API keys using intelligent keyword matching

### 3. Nutrition Calculator
- **BMR/TDEE Calculation:** Based on Mifflin-St Jeor equation
- **Macro Splits:** Protein, carbs, and fats for cutting, bulking, or maintenance
- **Personalized Tips:** Meal timing and nutrition advice based on your goals

## API Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | Login user | No |
| GET | `/api/profile` | Get user profile | Yes |
| PUT | `/api/profile` | Update user profile | Yes |
| POST | `/api/profile/metrics` | Log body metrics | Yes |
| GET | `/api/profile/metrics` | Get metrics history | Yes |
| DELETE | `/api/profile/metrics/:id` | Delete metrics entry | Yes |
| POST | `/api/nutrition/calculate` | Calculate macros | No |
| POST | `/api/chat` | Chat with AI trainer | No |
| POST | `/api/chat/reset` | Reset conversation history | No |
| GET | `/api/health` | Health check | No |

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── server.js              # Express app entry point
│   │   ├── database.js            # SQLite setup and migrations
│   │   └── routes/
│   │       ├── auth.js            # Authentication routes
│   │       ├── profile.js         # Profile & metrics management
│   │       ├── nutrition.js       # Macro calculation
│   │       └── chat.js            # AI chatbot with LLM integration
│   ├── data/                      # SQLite database (gitignored)
│   ├── .env.example               # Environment variables template
│   └── package.json
└── frontend/
    └── static/
        └── index.html             # Single-page application (HTML/CSS/JS)
```

## Database Schema

### Users Table
```sql
id, username, email, password_hash, height_cm, weight_kg, age, gender, created_at, updated_at
```

### User Metrics Table
```sql
id, user_id, weight_kg, height_cm, body_fat_percent, chest_cm, waist_cm, 
hips_cm, biceps_cm, thighs_cm, notes, recorded_at
```

## AI Integration Details

The chat system uses a layered approach:

1. **Primary:** LLM API (OpenAI-compatible) for intelligent, context-aware responses
2. **Fallback:** Keyword-based responses if LLM is unavailable
3. **Conversation Memory:** Maintains last 10 messages for context
4. **System Prompt:** Specialized fitness trainer personality with evidence-based advice

### Supported LLM Providers
- OpenAI (GPT-3.5, GPT-4)
- DashScope (Qwen models)
- Any OpenAI-compatible API endpoint
- Local models via Ollama, LM Studio, etc.

## License

MIT — See [LICENSE](LICENSE) for details.

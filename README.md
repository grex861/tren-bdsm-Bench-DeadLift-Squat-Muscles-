# TREN — AI Fitness Trainer 🏋️

**Bench · Deadlift · Squat · Muscles**

A full-stack web application featuring an AI-powered fitness trainer chatbot and nutrition calculator.

## Features

- 💬 **AI Fitness Coach** — Chat with an intelligent bot that provides workout advice, form cues, and programming tips
- 🍽️ **Nutrition Calculator** — Calculate your BMR, TDEE, and daily macros based on your body metrics and goals (cut/bulk/maintain)
- 🔐 **User Accounts** — Registration and authentication with JWT tokens
- 📊 **SQLite Database** — Persistent storage for user data

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React-Bootstrap, Bootstrap 5 |
| Backend | Node.js, Express.js |
| Database | SQLite3 |
| Auth | JWT + bcrypt |

## Getting Started

### Prerequisites

- Node.js >= 18
- npm >= 9

### Installation

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install

# Create .env file
cp backend/.env.example backend/.env
```

### Running the App

```bash
# Terminal 1 — Start backend
cd backend
npm start

# Terminal 2 — Start frontend dev server
cd frontend
npm start
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| POST | `/api/nutrition/calculate` | Calculate macros |
| POST | `/api/chat` | Chat with AI trainer |
| GET | `/api/health` | Health check |

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── server.js          # Express app entry
│   │   ├── database.js        # SQLite setup
│   │   └── routes/
│   │       ├── auth.js        # Auth routes
│   │       ├── nutrition.js   # Macro calculation
│   │       └── chat.js        # AI chatbot
│   └── data/                  # SQLite DB (gitignored)
├── frontend/
│   ├── src/
│   │   ├── App.js             # Router + state
│   │   ├── pages/             # Route pages
│   │   └── components/        # Reusable components
│   └── public/
└── .gitignore
```

## License

MIT — See [LICENSE](LICENSE) for details.

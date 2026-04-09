# TREN — AI Fitness Trainer 🏋️

> **Bench · Deadlift · Squat · Muscles**

A full-stack web application featuring an AI-powered fitness trainer chatbot, nutrition calculator, and comprehensive progress tracking.

---

## 📸 Demo

### AI Fitness Coach Chat
![AI Fitness Coach Chat](https://via.placeholder.com/800x450/1a1a2e/e94560?text=AI+Fitness+Coach+Chat)
*Chat with an AI trainer that provides science-based fitness advice.*

### Nutrition Calculator
![Nutrition Calculator](https://via.placeholder.com/800x450/1a1a2e/e94560?text=Nutrition+Calculator)
*Calculate your BMR, TDEE, and daily macros based on your goals.*

### Progress Tracking Dashboard
![Progress Tracking](https://via.placeholder.com/800x450/1a1a2e/e94560?text=Progress+Charts+and+Metrics)
*Track body measurements and visualize progress with interactive charts.*

---

## 🎯 Product Context

### End Users

- **Beginner gym-goers** who need guidance on training and nutrition
- **Intermediate lifters** looking to optimize their programs and macros
- **Fitness enthusiasts** who want to track their body measurements over time
- **Anyone** seeking personalized, science-based fitness advice

### Problem

Most people entering the gym lack access to reliable, personalized fitness guidance. Personal trainers are expensive, and generic internet advice is often contradictory or outright wrong. Users struggle with:

- Not knowing how much to eat or what macros to target
- Confusion about training programs and exercise form
- No systematic way to track body composition changes
- Lack of a knowledgeable resource to answer specific questions

### Solution

**TREN** provides an all-in-one fitness platform with an AI-powered coach that delivers evidence-based advice tailored to your body metrics, goals, and experience level. Combined with a nutrition calculator and progress tracker, users get everything they need in one place — for free.

---

## ✨ Features

### ✅ Implemented

| Feature | Description |
|---------|-------------|
| **User Authentication** | Registration, login, JWT-based sessions with token expiration |
| **AI Fitness Coach** | LLM-powered chatbot (OpenAI, DashScope, or any compatible provider) with conversation memory and keyword-based fallback |
| **Nutrition Calculator** | BMR/TDEE calculation using Mifflin-St Jeor equation with macro splits for cut/bulk/maintain |
| **Profile Management** | View and edit body metrics: weight, height, age, gender, body fat %, chest, waist, hips, biceps, thighs |
| **Progress Charts** | Interactive Chart.js graphs to visualize metrics history over time |
| **Metrics History** | Log, view, and delete body measurements with timestamps |
| **Responsive UI** | Dark-themed, mobile-friendly design built with Bootstrap 5 |
| **Persistent Storage** | SQLite database for reliable data storage |

### 🚧 Planned / Not Yet Implemented

| Feature | Description |
|---------|-------------|
| **Workout Logging** | Log individual exercises, sets, reps, and weight |
| **Exercise Library** | Database of exercises with form guides and muscle targeting |
| **Training Programs** | Pre-built and customizable workout programs (PPL, upper/lower, etc.) |
| **Meal Tracking** | Daily food diary with calorie and macro logging |
| **Goal Setting** | Set target weight, body fat, or strength milestones |
| **Social Features** | Share progress, compare with community, accountability partners |
| **Photo Progress** | Upload and compare body photos over time |
| **Mobile App** | Native iOS/Android application |
| **Export Data** | Download metrics and nutrition history as CSV/PDF |
| **Supplement Tracker** | Log supplements and track their effectiveness |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Vanilla JS, Bootstrap 5, Chart.js |
| **Backend** | Node.js, Express.js, OpenAI SDK |
| **Database** | SQLite3 |
| **Authentication** | JWT + bcrypt |
| **AI/LLM** | OpenAI-compatible API (GPT, Qwen, etc.) |

---

## 📖 Usage

### For End Users

1. **Open the app** in your browser at `http://localhost:5000`
2. **Register** a new account with your username, email, and password
3. **Set up your profile** — go to *Profile* and enter your height, weight, age, and gender
4. **Chat with the coach** — go to *Coach* and ask questions like:
   - *"How much protein do I need?"*
   - *"Give me a beginner workout program"*
   - *"How do I recover from a plateau?"*
5. **Calculate your macros** — go to *Nutrition*, enter your details, and get your daily calorie and macro targets
6. **Track your progress** — log body measurements in *Profile* and view your progress charts

---

## 🚀 Deployment

### System Requirements

- **OS:** Ubuntu 24.04 LTS (recommended, same as university VMs)
- **RAM:** 512 MB minimum, 1 GB recommended
- **Storage:** 1 GB free space
- **Network:** Open port `5000` (or custom port)

### Prerequisites (What to Install on the VM)

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install Node.js 20.x LTS via NodeSource
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node --version   # Should output v20.x.x
npm --version    # Should output 10.x.x

# Install PM2 for process management (optional but recommended)
sudo npm install -g pm2
```

### Step-by-Step Deployment Instructions

#### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd tren-bdsm-Bench-DeadLift-Squat-Muscles-
```

#### 2. Install Backend Dependencies

```bash
cd backend
npm install --production
```

#### 3. Configure Environment Variables

```bash
cp .env.example .env
nano .env
```

Edit the `.env` file:

```env
PORT=5000
JWT_SECRET=generate-a-strong-random-string-here

# AI Configuration (optional)
OPENAI_API_KEY=your-openai-api-key
OPENAI_API_MODEL=gpt-3.5-turbo
```

> **Note:** The app works without an AI API key — it falls back to intelligent keyword-based responses. However, for full AI-powered chat, provide a valid key.

#### 4. Start the Application

**Option A — Direct start:**

```bash
npm start
```

**Option B — Using PM2 (recommended for production):**

```bash
pm2 start src/server.js --name tren
pm2 save
pm2 startup
```

#### 5. Access the Application

Open your browser and navigate to:

```
http://<your-vm-ip>:5000
```

#### 6. (Optional) Set Up Nginx Reverse Proxy

```bash
sudo apt install -y nginx

sudo nano /etc/nginx/sites-available/tren
```

Add the following configuration:

```nginx
server {
    listen 80;
    server_name your-domain-or-ip;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/tren /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

#### 7. (Optional) Enable HTTPS with Let's Encrypt

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain-or-ip
```

### Health Check

Verify the server is running:

```bash
curl http://localhost:5000/api/health
# Expected response: {"status":"ok","timestamp":"..."}
```

---

## 📂 Project Structure

```
├── backend/
│   ├── src/
│   │   ├── server.js              # Express app entry point
│   │   ├── database.js            # SQLite setup and migrations
│   │   └── routes/
│   │       ├── auth.js            # Authentication (register/login)
│   │       ├── profile.js         # Profile & metrics management
│   │       ├── nutrition.js       # Macro calculation
│   │       ├── chat.js            # AI chatbot with LLM integration
│   │       └── recommendations.js # Fitness recommendations
│   ├── data/                      # SQLite database (gitignored)
│   ├── .env.example               # Environment variables template
│   ├── test-api.js                # API test script
│   └── package.json
└── frontend/
    └── static/
        └── index.html             # Single-page application (HTML/CSS/JS)
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | Login user | No |
| GET | `/api/profile` | Get user profile | Yes |
| PUT | `/api/profile` | Update user profile | Yes |
| POST | `/api/profile/metrics` | Log body metrics | Yes |
| GET | `/api/profile/metrics` | Get metrics history | Yes |
| DELETE | `/api/profile/metrics/:id` | Delete metrics entry | Yes |
| POST | `/api/nutrition/calculate` | Calculate macros | Yes |
| POST | `/api/recommendations/chat` | Chat with AI trainer | Yes |
| GET | `/api/health` | Health check | No |

---

## 🗄️ Database Schema

### Users Table
```sql
id, username, email, password_hash, height_cm, weight_kg, age, gender, created_at, updated_at
```

### User Metrics Table
```sql
id, user_id, weight_kg, height_cm, body_fat_percent, chest_cm, waist_cm,
hips_cm, biceps_cm, thighs_cm, notes, recorded_at
```

---

## 🤖 AI Integration Details

The chat system uses a layered approach:

1. **Primary:** LLM API (OpenAI-compatible) for intelligent, context-aware responses
2. **Fallback:** Keyword-based responses if LLM is unavailable
3. **Conversation Memory:** Maintains last 10 messages for context
4. **System Prompt:** Specialized fitness trainer personality with evidence-based advice

### Supported LLM Providers
- **OpenAI** (GPT-3.5, GPT-4)
- **DashScope** (Qwen models)
- **Any OpenAI-compatible API endpoint**
- **Local models** via Ollama, LM Studio, etc.

---

## 📄 License

MIT — See [LICENSE](LICENSE) for details.

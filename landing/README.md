# Landing

**A perception-aware message checker — see how your message lands before you send it.**

Landing is an AI-powered tone analysis tool that helps you craft better messages. Paste a draft, pick your audience (manager, client, friend, etc.), and Landing uses Google's Gemini API to predict how the recipient will perceive your message — complete with a tone score, trait breakdown, and rewritten alternatives.

---

## ✨ Features

- **Tone Scoring** — Get a 0–100 score for how appropriate your message is for the chosen audience.
- **Trait Breakdown** — Visual progress bars for traits like *Professional*, *Direct*, *Friendly*, etc.
- **Predicted Reaction** — A one-line quote summarising the likely emotional response from the recipient.
- **Alternative Rewrites** — Three AI-generated rewrites of your message in different tones, with one-click copy.
- **Multiple Audiences** — Analyse against Manager, Coworker, Client, Friend, Professor, or Other.

---

## 🏗️ Architecture

```
landing/
├── src/                  # React frontend (Vite)
│   ├── App.jsx           # Main application component
│   ├── main.jsx          # React entry point
│   ├── index.css         # Global styles & design tokens
│   └── assets/           # Static assets (images, SVGs)
├── backend/              # Python FastAPI backend
│   ├── main.py           # API server with Gemini integration
│   ├── .env              # Environment variables (API key)
│   └── test.py           # Quick Gemini connectivity test
├── public/               # Public static files (favicon, icons)
├── index.html            # HTML entry point
├── vite.config.js        # Vite configuration
└── package.json          # Node.js dependencies & scripts
```

| Layer    | Tech                          |
| -------- | ----------------------------- |
| Frontend | React 19 + Vite 8             |
| Backend  | Python, FastAPI               |
| AI       | Google Gemini API (gemini-3.6-flash) |
| Styling  | Vanilla CSS with CSS variables |
| Linting  | Oxlint                        |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v18+) and **npm**
- **Python** (3.10+) and **pip**
- A **Google Gemini API key** — get one at [aistudio.google.com](https://aistudio.google.com/)

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd landing
```

### 2. Set up the backend

```bash
cd backend

# Create and activate a virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux

# Install dependencies
pip install fastapi uvicorn python-dotenv google-genai

# Configure your API key
# Edit the .env file and replace the value with your own key:
echo GEMINI_API_KEY=your_api_key_here > .env

# Start the backend server
uvicorn main:app --reload
```

The API will be available at **http://127.0.0.1:8000**.

### 3. Set up the frontend

```bash
# From the project root (landing/)
npm install
npm run dev
```

The app will be available at **http://localhost:5173**.

---

## 🔌 API Reference

### `POST /api/analyze`

Analyzes a message's tone for a given audience.

**Request Body:**

```json
{
  "message": "Hey, can you get this done by EOD?",
  "audience": "Manager"
}
```

**Response:**

```json
{
  "score": 72,
  "traits": [
    { "label": "Professional", "value": 65, "color": "#3b82f6" },
    { "label": "Direct", "value": 85, "color": "#8b5cf6" },
    { "label": "Polite", "value": 50, "color": "#f59e0b" }
  ],
  "prediction": "Feels slightly demanding but gets the point across.",
  "alternatives": [
    {
      "tone": "More Polite",
      "text": "Would it be possible to have this completed by end of day? Thank you!"
    },
    {
      "tone": "More Casual",
      "text": "Any chance you could wrap this up today?"
    },
    {
      "tone": "More Formal",
      "text": "I would appreciate it if this could be finalized by close of business today."
    }
  ]
}
```

---

## 🛠️ Available Scripts

| Command           | Description                            |
| ------------------ | -------------------------------------- |
| `npm run dev`      | Start the Vite dev server with HMR     |
| `npm run build`    | Build for production into `dist/`      |
| `npm run preview`  | Preview the production build locally   |
| `npm run lint`     | Run Oxlint on the codebase             |

---

## ⚠️ Important Notes

- **API Key Security** — The `.env` file contains your Gemini API key. **Never commit it to a public repository.** Add `backend/.env` to your `.gitignore`.
- **CORS** — The backend only allows requests from `http://localhost:5173` and `http://127.0.0.1:5173`. Update `main.py` if you deploy to a different origin.
- **Model** — The backend currently uses `gemini-3.6-flash`. You can change the model in `backend/main.py`.

---

## 📄 License

This project is private and not currently published under an open-source license.

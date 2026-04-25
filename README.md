# 🎓 StudyAI — AI-Powered Learning Platform

> **Created by Karim Hasabelnaby**  
> AI Study Assistant with RAG pipeline, PDF chat, and multi-project management.

---

## ✨ Features

- 📚 **Project-based Learning** — Organize subjects into projects
- 📄 **PDF Upload & Indexing** — Automatic chunking + FAISS vector indexing
- 🤖 **AI Chat (RAG)** — Context-aware answers via LLaMA 3.2
- 💬 **Multi-session Chats** — Multiple chat sessions per project with history
- 🔐 **JWT Auth** — Registration, email OTP verification, password reset
- 👨‍💼 **Admin Panel** — User management, feature toggles, platform settings
- 📬 **Contact System** — Email contact form
- ⚙️ **Dynamic Settings** — Admin-controlled content and feature flags

---

## 🏗️ Architecture

```
studyai/
├── backend/              # Flask REST API
│   ├── app.py            # App factory
│   ├── models/           # SQLAlchemy models
│   ├── routes/           # Blueprint routes
│   │   ├── auth_routes.py
│   │   ├── project_routes.py
│   │   ├── chat_routes.py
│   │   ├── admin_routes.py
│   │   ├── settings_routes.py
│   │   └── contact_routes.py
│   ├── services/
│   │   ├── rag/          # RAG pipeline (PDF→Chunks→FAISS→LLaMA)
│   │   └── auth/         # Email OTP, reset
│   ├── utils/
│   │   ├── feature_check.py
│   │   └── seed.py
│   ├── uploads/          # Stored PDFs
│   └── vector_db/        # FAISS indices per project
│
└── frontend/             # React + Vite
    └── src/
        ├── App.jsx       # Full SPA (all pages)
        └── main.jsx
```

---

## 🚀 Quick Start

### 1. Install Ollama + LLaMA 3.2

```bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Pull LLaMA 3.2
ollama pull llama3.2

# Start Ollama server
ollama serve
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

pip install -r requirements.txt
python app.py
```

Backend runs at: `http://localhost:5000`  
Default admin: `admin@studyai.com` / `admin123`

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:3000`

### 4. Environment Variables (backend)

Create `backend/.env`:
```env
SECRET_KEY=your-secret-key
JWT_SECRET_KEY=your-jwt-secret
DATABASE_URL=sqlite:///studyai.db
MAIL_SERVER=smtp.gmail.com
MAIL_USERNAME=your@gmail.com
MAIL_PASSWORD=your-app-password
ADMIN_EMAIL=admin@example.com
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2
```

### 5. Docker (optional)

```bash
docker-compose up --build
```

---

## 🧠 RAG Pipeline

```
PDF File
  ↓ PyMuPDF (text extraction)
  ↓ Chunking (800 tokens, 100 overlap)
  ↓ sentence-transformers/all-MiniLM-L6-v2 (embeddings)
  ↓ FAISS index (stored per project)
  ↓
User Question
  ↓ Embed question
  ↓ Top-K similar chunks retrieved
  ↓ Prompt + context → LLaMA 3.2 via Ollama
  ↓ Answer returned
```

---

## 🔐 Auth Flow

1. Register with name/email/password
2. OTP sent to email (10 min expiry)
3. Verify OTP → account activated
4. Login → JWT token (24h)
5. Forgot password → reset link via email

---

## 👨‍💼 Admin Panel

- **Dashboard**: User and project stats
- **Users**: View, block/unblock users
- **Projects**: View, enable/disable projects  
- **Settings**: Edit About/Contact content, toggle features

Default admin credentials:
- Email: `admin@studyai.com`
- Password: `admin123`

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Flask, SQLAlchemy, JWT |
| AI Model | LLaMA 3.2 via Ollama |
| Embeddings | sentence-transformers/all-MiniLM-L6-v2 |
| Vector DB | FAISS |
| PDF Parsing | PyMuPDF |
| Frontend | React 18, Vite |
| Database | SQLite (dev) / PostgreSQL (prod) |

---

## 📄 API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/verify-otp` | Verify email OTP |
| POST | `/api/auth/login` | Login → JWT |
| GET | `/api/auth/me` | Current user |
| POST | `/api/auth/forgot-password` | Send reset email |
| POST | `/api/auth/reset-password` | Reset password |

### Projects
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/projects/` | List projects |
| POST | `/api/projects/` | Create project |
| GET | `/api/projects/:id` | Get project + files |
| PUT | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |
| POST | `/api/projects/:id/upload` | Upload PDF |
| DELETE | `/api/projects/:id/files/:fid` | Delete file |

### Chats
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/chats/project/:id` | List chats |
| POST | `/api/chats/project/:id` | Create chat |
| GET | `/api/chats/:id` | Get chat + messages |
| POST | `/api/chats/:id/message` | Send message (RAG) |
| PUT | `/api/chats/:id` | Rename chat |
| POST | `/api/chats/:id/clear` | Clear messages |
| DELETE | `/api/chats/:id` | Delete chat |

---

## 🎨 Design

Dark-themed UI with:
- Deep space color palette (`#080812` bg, `#6c63ff` accent)
- Outfit + Space Mono fonts
- Smooth animations and micro-interactions
- Glassmorphism cards
- Typing indicator for AI responses

---

## 👤 Created By

**Karim Hasabelnaby**  
AI-Powered Learning Platform

---

## 📝 License

MIT License — Free to use and modify.

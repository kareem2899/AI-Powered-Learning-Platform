#!/usr/bin/env bash
# ── StudyAI Quick Start ─────────────────────────────────────────────────────
# NOTE: No "set -e" — we handle errors manually so one warning doesn't kill everything

GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Resolve the directory this script lives in (works even if called from elsewhere)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"
VENV_DIR="$BACKEND_DIR/venv"
VENV_PYTHON="$VENV_DIR/bin/python"
VENV_PIP="$VENV_DIR/bin/pip"

echo -e "${CYAN}"
echo "  ┌──────────────────────────────────────────┐"
echo "  │   🎓  StudyAI — Quick Start Script        │"
echo "  │      Created by Karim Hasabelnaby         │"
echo "  └──────────────────────────────────────────┘"
echo -e "${NC}"

# ── 1. Ollama ────────────────────────────────────────────────────────────────
echo -e "${YELLOW}[1/4] Checking Ollama...${NC}"
if ! command -v ollama &>/dev/null; then
  echo "  Ollama not found. Installing..."
  curl -fsSL https://ollama.com/install.sh | sh
fi

# Only start ollama serve if it's not already running
if ! pgrep -x "ollama" &>/dev/null; then
  echo "  Starting Ollama in background..."
  ollama serve &>/dev/null &
  sleep 3
else
  echo "  Ollama already running."
fi

echo "  Pulling llama3.2 model (first run may take several minutes)..."
ollama pull llama3.2
echo -e "  ${GREEN}✓ Ollama ready${NC}"

# ── 2. Python venv ───────────────────────────────────────────────────────────
echo -e "${YELLOW}[2/4] Setting up Python backend...${NC}"

# Pick python3.11 if available, fall back to python3
if command -v python3.11 &>/dev/null; then
  PY="python3.11"
elif command -v python3 &>/dev/null; then
  PY="python3"
else
  echo -e "${RED}  ✗ Python 3 not found. Please install Python 3.11.${NC}"
  exit 1
fi

echo "  Using: $($PY --version)"

# Create venv if it doesn't exist
if [ ! -d "$VENV_DIR" ]; then
  echo "  Creating virtual environment..."
  $PY -m venv "$VENV_DIR"
fi

# Always use the venv's pip and python directly — don't rely on "source activate"
echo "  Installing/updating dependencies..."
"$VENV_PIP" install --upgrade pip setuptools wheel -q
"$VENV_PIP" install -r "$BACKEND_DIR/requirements.txt" -q

if [ ! -f "$BACKEND_DIR/.env" ]; then
  cp "$BACKEND_DIR/.env.example" "$BACKEND_DIR/.env"
  echo -e "  ${YELLOW}⚠  Created backend/.env — edit it to add your email credentials (optional).${NC}"
fi

echo -e "  ${GREEN}✓ Backend dependencies ready${NC}"

# ── 3. Flask ─────────────────────────────────────────────────────────────────
echo -e "${YELLOW}[3/4] Starting Flask backend (port 5000)...${NC}"

# Run Flask using the venv python directly — no "source activate" needed
cd "$BACKEND_DIR"
"$VENV_PYTHON" app.py &
BACKEND_PID=$!
sleep 2

# Quick health-check
if kill -0 $BACKEND_PID 2>/dev/null; then
  echo -e "  ${GREEN}✓ Flask running (PID $BACKEND_PID)${NC}"
else
  echo -e "${RED}  ✗ Flask failed to start. Check the error above.${NC}"
  exit 1
fi

# ── 4. Frontend ──────────────────────────────────────────────────────────────
echo -e "${YELLOW}[4/4] Setting up React frontend...${NC}"
cd "$FRONTEND_DIR"

if [ ! -d "node_modules" ]; then
  echo "  Installing npm packages..."
  npm install
fi

npm run dev &
FRONTEND_PID=$!
sleep 2
echo -e "  ${GREEN}✓ Frontend running (PID $FRONTEND_PID)${NC}"

# ── Done ─────────────────────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}╔══════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║  ✅  StudyAI is running!                          ║${NC}"
echo -e "${GREEN}║                                                    ║${NC}"
echo -e "${GREEN}║  Frontend:  http://localhost:3000                  ║${NC}"
echo -e "${GREEN}║  Backend:   http://localhost:5000                  ║${NC}"
echo -e "${GREEN}║  Admin:     admin@studyai.com / admin123           ║${NC}"
echo -e "${GREEN}║                                                    ║${NC}"
echo -e "${GREEN}║  Press Ctrl+C to stop all services.                ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════════╝${NC}"

# Clean shutdown on Ctrl+C
trap "echo ''; echo 'Shutting down...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" SIGINT SIGTERM
wait

#!/bin/bash

echo "Starting ATS Full Stack Application..."

# Make the script executable if needed
chmod +x ./start_backend.sh

# Start backend in a new terminal
if [[ "$OSTYPE" == "darwin"* ]]; then
  # macOS
  osascript -e 'tell app "Terminal" to do script "cd \"$(pwd)\" && ./start_backend.sh"'
else
  # Linux
  if command -v gnome-terminal &> /dev/null; then
    gnome-terminal -- bash -c "$(pwd)/start_backend.sh; exec bash"
  elif command -v xterm &> /dev/null; then
    xterm -e "$(pwd)/start_backend.sh; exec bash" &
  else
    echo "No suitable terminal found. Starting backend in background."
    ./start_backend.sh &
  fi
fi

# Wait a moment for backend to start
echo "Waiting for backend to initialize..."
sleep 3

# Start frontend in a new terminal
if [[ "$OSTYPE" == "darwin"* ]]; then
  # macOS
  osascript -e 'tell app "Terminal" to do script "cd \"$(pwd)/frontend\" && npm run dev"'
else
  # Linux
  if command -v gnome-terminal &> /dev/null; then
    gnome-terminal -- bash -c "cd \"$(pwd)/frontend\" && npm run dev; exec bash"
  elif command -v xterm &> /dev/null; then
    xterm -e "cd \"$(pwd)/frontend\" && npm run dev; exec bash" &
  else
    echo "No suitable terminal found. Starting frontend in background."
    (cd frontend && npm run dev) &
  fi
fi

# Open browser to the app (after a short delay)
echo "Opening browser..."
sleep 2

if [[ "$OSTYPE" == "darwin"* ]]; then
  # macOS
  open "http://localhost:3000/api-connect"
else
  # Linux
  if command -v xdg-open &> /dev/null; then
    xdg-open "http://localhost:3000/api-connect"
  elif command -v gnome-open &> /dev/null; then
    gnome-open "http://localhost:3000/api-connect"
  else
    echo "Could not open browser automatically. Please navigate to:"
    echo "http://localhost:3000/api-connect"
  fi
fi

echo
echo "=============================================="
echo "System started. Use the following URLs:"
echo "* Backend: http://localhost:8000"
echo "* Frontend: http://localhost:3000"
echo "* API Docs: http://localhost:8000/docs"
echo "=============================================="
echo 
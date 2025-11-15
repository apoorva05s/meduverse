# MedEd Pro - AI-Based Medical Education Platform

A comprehensive full-stack medical education and patient-simulator platform with AI-powered features, 3D anatomy visualization, and interactive case studies.

## 🏗️ Architecture

- **Frontend**: React + TypeScript (Vite) on port 3000
- **Backend**: FastAPI (Python) on port 8000
- **Database**: PostgreSQL
- **AI Services**: Google Gemini API, IBM Watson Health

## 📋 Prerequisites

- Node.js 18+ and npm/yarn
- Python 3.11+
- PostgreSQL 14+
- Google Gemini API key
- IBM Watson Health API key (optional)

## 🚀 Quick Start

### 1. Database Setup

```bash
# Create PostgreSQL database
createdb meduuu

# Or using psql
psql -U postgres
CREATE DATABASE meduuu;
\q
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On macOS/Linux:
source venv/bin/activate
# On Windows:
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file (copy from .env.example)
cp .env.example .env

# Edit .env with your configuration:
# - DATABASE_URL=postgresql://postgres:postgres@localhost:5432/meduuu
# - GEMINI_API_KEY=your-gemini-api-key-here
# - JWT_SECRET=your-secret-key
# - GEMINI_API_KEY=your-gemini-api-key-here

# Run database migrations
alembic upgrade head

# Start backend server
uvicorn main:app --reload --port 8000
```

### 3. Frontend Setup

```bash
cd UI:UX

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will be available at `http://localhost:3000` and backend at `http://localhost:8000`.

## 📁 Project Structure

```
meduuu/
├── backend/
│   ├── alembic/              # Database migrations
│   ├── routers/              # API route handlers
│   │   ├── auth.py           # Authentication endpoints
│   │   ├── library.py        # Digital library endpoints
│   │   ├── ai.py             # AI chatbot & case generator
│   │   ├── simulator.py      # Patient simulator
│   │   ├── watson.py         # IBM Watson integration
│   │   └── anatomy.py        # 3D models endpoints
│   ├── models.py             # SQLModel database models
│   ├── schemas.py            # Pydantic schemas
│   ├── db.py                 # Database configuration
│   ├── auth_utils.py         # JWT & password utilities
│   ├── deps.py               # FastAPI dependencies
│   ├── main.py               # FastAPI application
│   └── static/               # Static files (PDFs, 3D models)
│       ├── library/          # Uploaded PDFs
│       └── anatomy/           # 3D model files (.glb/.gltf)
├── UI:UX/
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── services/         # API service layer
│   │   ├── context/          # React context (auth, etc.)
│   │   └── hooks/            # Custom React hooks
│   └── package.json
└── README.md
```

## 🔑 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh access token

### Digital Library
- `GET /api/library` - List documents (with search & pagination)
- `GET /api/library/:id` - Get document details
- `POST /api/library` - Upload PDF (admin only)
- `DELETE /api/library/:id` - Delete document (admin only)
- `GET /api/library/:id/file` - Download PDF file

### 3D Models
- `GET /api/models/models` - List all 3D models
- `GET /api/models/models/:id` - Get model details
- `GET /api/models/asset/:filename` - Get model file

### AI Services
- `POST /api/ai/chat` - AI chatbot conversation
- `POST /api/ai/generate-case` - Generate patient case
- `POST /api/ai/embedding` - Create text embeddings

### Patient Simulator
- `GET /api/sim/:case_id/start` - Start simulation
- `POST /api/sim/:sim_id/action` - Take action in simulation
- `GET /api/sim/:sim_id` - Get simulation state

### Drug Interactions
- `GET /api/drugs/check?drug1=X&drug2=Y` - Check drug interactions

## 🗄️ Database Schema

### Users
- `id`, `name`, `email`, `password_hash`, `role`, `created_at`

### LibraryDocs
- `id`, `title`, `author`, `tags`, `description`, `file_path`, `uploaded_by`, `created_at`

### Models
- `id`, `name`, `system`, `organ`, `file_path`, `labels_json`, `layers_json`

### Cases
- `id`, `title`, `system`, `difficulty`, `json_content`, `created_by`, `created_at`

### Conversations
- `id`, `user_id`, `messages_json`, `created_at`

### Simulations
- `id`, `case_id`, `user_id`, `state_json`, `score`, `created_at`, `updated_at`

### AIUsage
- `id`, `user_id`, `endpoint`, `tokens_in`, `tokens_out`, `cost_estimate`, `timestamp`

## 🧪 Testing

### Backend Tests
```bash
cd backend
pytest tests/ -v --cov=.
```

### Frontend Tests
```bash
cd UI:UX
npm test
```

## 🔒 Environment Variables

Create a `.env` file in the `backend/` directory:

```env
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/meduuu

# JWT
JWT_SECRET=your-secret-key-change-this-in-production

# Google Gemini
GEMINI_API_KEY=your-gemini-api-key-here

# Google Gemini
GEMINI_API_KEY=your-gemini-api-key-here

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000
```

## 🎨 UI/UX

The UI is built with:
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **Radix UI** components
- **Three.js** for 3D anatomy viewer
- **react-pdf** for PDF viewing

**Important**: The UI/UX design must remain exactly as shown in the Figma screenshots. Only modify code logic, not visual appearance.

## 🚨 Medical Safety Disclaimer

All AI-generated content includes the following disclaimer:
> "I am an educational assistant and not a substitute for clinical judgement. For emergencies seek a licensed professional."

## 📝 Features

### ✅ Implemented
- [x] User authentication (register, login, refresh tokens)
- [x] Digital library with PDF upload/view/delete
- [x] 3D anatomy viewer with model loading
- [x] AI chatbot with conversation history
- [x] AI case generator (structured JSON output)
- [x] Patient simulator with state machine
- [x] Drug interactions with Gemini AI
- [x] AI usage tracking and cost estimation
- [x] Database migrations with Alembic
- [x] JWT authentication with refresh tokens

### 🔄 In Progress
- [ ] Complete frontend-backend integration
- [ ] 3D viewer controls (rotate, zoom, labels, layers)
- [ ] PDF viewer integration
- [ ] React Router setup
- [ ] Authentication context

## 🐛 Troubleshooting

### Backend Issues

**Database connection error:**
- Ensure PostgreSQL is running
- Check DATABASE_URL in .env
- Verify database exists: `psql -U postgres -l`

**Import errors:**
- Activate virtual environment
- Reinstall dependencies: `pip install -r requirements.txt`

**Port already in use:**
- Change port in uvicorn command: `--port 8001`

### Frontend Issues

**Module not found:**
- Run `npm install` again
- Clear node_modules and reinstall

**API connection error:**
- Check backend is running on port 8000
- Verify CORS settings in backend/main.py
- Check browser console for errors

## 📚 Additional Resources

- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [React Router Documentation](https://reactrouter.com/)
- [Three.js Documentation](https://threejs.org/docs/)
- [Google Gemini API Documentation](https://ai.google.dev/docs/)

## 📄 License

This project is for educational purposes.

## 👥 Contributing

1. Follow the existing code structure
2. Maintain UI/UX design exactly as specified
3. Add tests for new features
4. Update documentation

## 🎯 Next Steps

1. Complete frontend API integration
2. Add React Router for navigation
3. Implement authentication context
4. Connect all components to backend
5. Add comprehensive error handling
6. Write integration tests
7. Deploy to production (when ready)

---

**Note**: This is a production-grade architecture. Ensure all environment variables are properly configured before deployment.


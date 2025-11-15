# MedEd Pro - Upgrade Documentation

This document describes the three major upgrades implemented in the MedEd Pro platform.

## Table of Contents

1. [Dashboard - Real-time Monitoring](#1-dashboard---real-time-monitoring)
2. [Case Generator - Assessment System](#2-case-generator---assessment-system)
3. [Chat - Random Patient Generation](#3-chat---random-patient-generation)
4. [API Endpoints](#api-endpoints)
5. [Testing](#testing)

---

## 1. Dashboard - Real-time Monitoring

### Overview
The dashboard now features real-time updates via WebSocket connections, displaying live student metrics, learning progress, stress/wellness indicators, and platform usage statistics.

### Features
- **Real-time student metrics**: Cases completed, quizzes completed, accuracy rate
- **Learning progress**: Module-wise progress tracking (Anatomy, Pharmacology, Pathology, Physiology)
- **Stress & wellness indicators**: Dynamic stress levels, sleep quality, study balance
- **Platform usage stats**: Active users, API calls (last minute/hour), concurrent simulations
- **Fully functional navigation**: All dashboard buttons now navigate correctly to their respective pages

### Technical Implementation

#### Backend
- **WebSocket Endpoint**: `ws://localhost:8000/api/realtime`
  - Authentication via JWT token in query parameter
  - Broadcasts `student_update` and `platform_usage` events
  - Automatic reconnection and ping/pong keepalive

- **REST Endpoint**: `GET /api/dashboard/stats`
  - Returns snapshot of current dashboard statistics
  - Includes both student metrics and platform usage

- **Metrics Utility**: `backend/utils/metrics.py`
  - `compute_stress_wellness()`: Calculates stress (0-100) and wellness (0-100) from activity stream
  - `compute_performance_metrics()`: Calculates performance matrix
  - `compute_learning_progress()`: Computes module-wise progress percentages

#### Frontend
- **Dashboard Component**: `UI:UX/src/components/Dashboard.tsx`
  - Connects to WebSocket on mount
  - Updates metrics in real-time from WebSocket messages
  - Falls back to REST endpoint for initial load
  - All navigation buttons use React Router

### Example Usage

#### WebSocket Connection (JavaScript)
```javascript
const token = localStorage.getItem('access_token');
const ws = new WebSocket(`ws://localhost:8000/api/realtime?token=${token}`);

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.type === 'student_update') {
    console.log('Student metrics:', data.data);
  } else if (data.type === 'platform_usage') {
    console.log('Platform stats:', data.data);
  }
};
```

#### REST API Call
```bash
curl -X GET "http://localhost:8000/api/dashboard/stats" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 2. Case Generator - Assessment System

### Overview
The Case Generator now includes a fully functional assessment system. After generating a case, users can click "Start Assessment" to generate AI-powered questions based on the case, take the assessment, and receive graded results.

### Features
- **Assessment Generation**: AI generates 5-8 questions from the generated case
- **Question Types**: Multiple choice (MCQ) and short answer questions
- **Automatic Grading**: MCQs graded automatically, short answers graded via AI rubric
- **Results Display**: Detailed feedback showing correct/incorrect answers, points earned, and explanations

### Technical Implementation

#### Backend Models
- **CaseAssessment**: Stores assessment questions and metadata
- **AssessmentRecord**: Stores user submissions and scores

#### Backend Endpoints

1. **Generate Assessment**
   ```
   POST /api/cases/{case_id}/assessments/generate
   ```
   - Takes case ID
   - Generates questions using Gemini AI
   - Returns assessment with questions and metadata

2. **Submit Assessment**
   ```
   POST /api/cases/{case_id}/assessments/{assessment_id}/submit
   ```
   - Accepts user answers
   - Grades MCQs automatically
   - Grades short answers using AI rubric (0-1 score)
   - Returns detailed feedback and final score

#### Frontend
- **CaseGenerator Component**: Wires "Start Assessment" button
- **AssessmentPage Component**: New component for displaying and submitting assessments
- **Navigation**: Routes to `/assessment` with state containing questions

### Example Usage

#### Generate Assessment
```bash
curl -X POST "http://localhost:8000/api/cases/1/assessments/generate" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"case_id": 1}'
```

**Response:**
```json
{
  "assessment_id": 123,
  "case_id": 1,
  "questions": [
    {
      "id": "q1",
      "type": "mcq",
      "stem": "What is the most likely diagnosis?",
      "choices": ["Option A", "Option B", "Option C", "Option D"],
      "correct": "Option A",
      "points": 2,
      "rubric": ""
    },
    {
      "id": "q2",
      "type": "short",
      "stem": "Explain the pathophysiology.",
      "choices": [],
      "correct": "Key points: point1, point2, point3",
      "points": 3,
      "rubric": "Key points to look for: point1, point2, point3"
    }
  ],
  "metadata": {
    "difficulty": "intermediate",
    "time_limit_min": 15
  }
}
```

#### Submit Assessment
```bash
curl -X POST "http://localhost:8000/api/cases/1/assessments/123/submit" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "answers": [
      {"id": "q1", "answer": "Option A"},
      {"id": "q2", "answer": "The pathophysiology involves..."}
    ]
  }'
```

**Response:**
```json
{
  "score": 85.5,
  "total_points": 10,
  "earned_points": 8.5,
  "feedback": {
    "q1": {
      "correct": true,
      "points_earned": 2,
      "feedback": "Correct!"
    },
    "q2": {
      "correct": true,
      "points_earned": 6.5,
      "score": 0.87,
      "feedback": "Key points expected: point1, point2, point3"
    }
  }
}
```

---

## 3. Chat - Random Patient Generation

### Overview
The Chat page now automatically generates a random patient profile when opened, including an Indian name, age, gender, and chief complaint. This provides variety and realism to the patient simulation experience.

### Features
- **AI-Generated Profiles**: Uses Gemini AI to generate realistic patient profiles
- **Indian Names**: Ensures culturally appropriate names
- **Validation**: Validates age (1-100), gender (Male/Female/Others), and complaint length
- **Fallback System**: Uses curated list of Indian names if AI fails

### Technical Implementation

#### Backend Endpoint
```
GET /api/chat/random-patient
```

- Generates patient via AI (preferred) or deterministic fallback
- Returns patient object with name, age, gender, chief complaint, and vitals

#### Frontend
- **ChatPage Component**: Fetches random patient on mount
- **Patient Info Panel**: Displays generated patient information

### Example Usage

#### Get Random Patient
```bash
curl -X GET "http://localhost:8000/api/chat/random-patient" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response:**
```json
{
  "patient": {
    "name": "Asha Patel",
    "age": 34,
    "gender": "Female",
    "chief_complaint": "Shortness of breath for 3 days",
    "vitals": {
      "bp": "120/78",
      "hr": 88,
      "temp_c": 37.2,
      "spo2": 98
    }
  }
}
```

---

## API Endpoints Summary

### New Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `WS` | `/api/realtime` | WebSocket for real-time dashboard updates |
| `GET` | `/api/dashboard/stats` | Snapshot of dashboard statistics |
| `POST` | `/api/cases/{case_id}/assessments/generate` | Generate assessment from case |
| `POST` | `/api/cases/{case_id}/assessments/{assessment_id}/submit` | Submit assessment answers |
| `GET` | `/api/chat/random-patient` | Get random patient profile |

### WebSocket Events

#### `student_update`
```json
{
  "type": "student_update",
  "data": {
    "user_id": 1,
    "cases_completed": 42,
    "quizzes_completed": 15,
    "accuracy": 87.5,
    "learning_progress": {
      "anatomy": 85,
      "pharmacology": 72,
      "pathology": 90,
      "physiology": 68
    },
    "stress": 45,
    "wellness": 75,
    "last_activity_ts": "2024-01-15T10:30:00Z"
  }
}
```

#### `platform_usage`
```json
{
  "type": "platform_usage",
  "data": {
    "active_users_count": 25,
    "api_calls_last_min": 150,
    "api_calls_last_hour": 8500,
    "concurrent_simulations": 12
  }
}
```

---

## Testing

### Backend Tests

Tests should be created in `backend/tests/`:

1. **WebSocket Tests** (`test_realtime.py`)
   - Test WebSocket connection
   - Test authentication
   - Test message broadcasting
   - Test metrics computation

2. **Assessment Tests** (`test_assessments.py`)
   - Test assessment generation
   - Test assessment submission
   - Test MCQ grading
   - Test short answer grading with rubric
   - Test database persistence

3. **Random Patient Tests** (`test_chat.py`)
   - Test random patient generation
   - Test fallback logic
   - Test JSON schema validation
   - Test Indian name validation

### Frontend Tests

1. **Dashboard Component**
   - Test WebSocket connection
   - Test metrics updates
   - Test navigation buttons

2. **CaseGenerator Component**
   - Test assessment generation flow
   - Test navigation to assessment page

3. **ChatPage Component**
   - Test random patient fetching
   - Test patient info display

### Manual Testing Checklist

- [ ] Dashboard loads and displays metrics
- [ ] WebSocket connects and receives updates
- [ ] All dashboard buttons navigate correctly
- [ ] Case Generator generates cases
- [ ] Assessment button generates assessment
- [ ] Assessment page displays questions
- [ ] Assessment submission works
- [ ] Results page shows correct feedback
- [ ] Chat page loads random patient
- [ ] Patient info displays correctly
- [ ] All API endpoints return expected data

---

## Database Schema Changes

### New Tables

1. **CaseAssessment**
   - `id`: Primary key
   - `case_id`: Foreign key to Cases
   - `assessment_json`: JSON string of questions
   - `metadata_json`: JSON string of metadata
   - `created_at`: Timestamp

2. **AssessmentRecord**
   - `id`: Primary key
   - `assessment_id`: Foreign key to CaseAssessment
   - `user_id`: Foreign key to User
   - `case_id`: Foreign key to Cases
   - `answers_json`: JSON string of user answers
   - `score`: Overall score (0-100)
   - `total_points`: Total possible points
   - `earned_points`: Points earned
   - `submitted_at`: Timestamp

### Migration

Run the following to create tables:
```bash
cd backend
python -c "from db import engine; from models import SQLModel; SQLModel.metadata.create_all(engine)"
```

---

## Configuration

### Environment Variables

No new environment variables required. Uses existing:
- `GEMINI_API_KEY`: For AI generation
- `JWT_SECRET`: For WebSocket authentication

### CORS

WebSocket connections require CORS to be configured. Already set in `backend/main.py`:
```python
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
```

---

## Troubleshooting

### WebSocket Connection Issues
- Verify JWT token is valid
- Check CORS settings
- Ensure WebSocket endpoint is accessible
- Check browser console for connection errors

### Assessment Generation Fails
- Verify Gemini API key is configured
- Check case data is valid JSON
- Review backend logs for AI errors

### Random Patient Not Loading
- Check API endpoint is accessible
- Verify authentication token
- Check fallback logic is working

---

## Future Enhancements

1. **Dashboard**
   - Add more granular activity tracking
   - Implement stress/wellness recommendations
   - Add historical trend charts

2. **Assessments**
   - Add timer functionality
   - Support more question types
   - Add assessment history/review

3. **Random Patients**
   - Add more demographic variety
   - Include medical history
   - Add photo generation (if needed)

---

## Support

For issues or questions, please refer to the main project documentation or contact the development team.


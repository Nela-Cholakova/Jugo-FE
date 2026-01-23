# How the Front-End Works

This document explains the architecture and flow of the JUGO front-end application.

## Tech Stack

- **React 19** for UI components
- **Vite** for dev server and bundling
- **Native fetch API** for backend communication (no axios/other libraries)

## Application Structure

### Entry Point
[web-app/src/main.jsx](web-app/src/main.jsx) → [web-app/src/App.jsx](web-app/src/App.jsx) → [web-app/src/pages/Homepage.jsx](web-app/src/pages/Homepage.jsx)

The app is a single-page application. Everything happens on the `Homepage` component.

### Main Components

**Homepage** ([pages/Homepage.jsx](web-app/src/pages/Homepage.jsx))
- Root component that holds all application state
- Manages: uploaded image, analysis results, logs, loading states
- Splits the UI into left (upload) and right (results/chat) sections

**UploadPanel** ([components/UploadPanel.jsx](web-app/src/components/UploadPanel.jsx))
- Handles drag-and-drop, file picker, and mobile camera upload
- Shows image preview after upload
- Automatically triggers streaming analysis when a file is selected
- Locks uploads while analysis is running to prevent concurrent requests

**TabsSection** ([components/TabsSection.jsx](web-app/src/components/TabsSection.jsx))
- Displays tabs for different views: Results, Analysis Logs, Chat
- Shows loading spinner during analysis
- Conditionally renders content based on analysis state

**TitleSuggestion** ([components/TitleSuggestion.jsx](web-app/src/components/TitleSuggestion.jsx))
- Displays the IBCS compliance check results (WHO/WHERE, WHAT, WHEN)
- Shows the suggested improved title
- Color-codes compliance status (green checkmarks, red X's)

**ChatBot** ([components/ChatBot.jsx](web-app/src/components/ChatBot.jsx))
- AI assistant that answers questions about the analyzed dashboard
- Locked until analysis completes successfully
- Maintains conversation history
- Can validate custom titles against IBCS rules (user types "check this title: ...")

## Data Flow

### 1. Image Upload
```
User selects image → UploadPanel
  ↓
Sets preview + filename
  ↓
Calls analyzeStream() from api/analyzeStream.js
  ↓
Triggers onStreamStart() → Homepage sets loading=true
```

### 2. Streaming Analysis
```
POST /analyze/stream (SSE-style streaming)
  ↓
Backend sends log events in real-time
  ↓
onStreamLog() → Homepage appends to logs array
  ↓
UI shows logs in "Analysis Logs" tab
  ↓
Backend sends final result event
  ↓
onStreamFinish() → Homepage stores result, sets loading=false
```

### 3. Display Results
```
Homepage passes analysisResult to TabsSection
  ↓
TitleSuggestion shows IBCS check + suggested title
  ↓
User can view results or switch to chat
```

### 4. Chat Interaction
```
User types message → ChatBot
  ↓
If message contains "check this title:"
  → POST /rule-checker/check
  → Display IBCS validation
  ↓
Otherwise:
  → POST /chat/ask with conversation history + analysis context
  → Display LLM response
```

## API Integration

All API calls are in [web-app/src/api/](web-app/src/api/).

### analyze.js
- `analyzeChart(file)` - Simple analysis (not used by UI, kept for compatibility)
- `detectYolo(file, opts)` - YOLO object detection
- `getYoloCrops(file, opts)` - Get cropped regions
- `runOcr(file, opts)` - OCR extraction
- `ruleCheckTitle(payload)` - Validate title against IBCS rules
- `getYoloHealth()`, `getOcrHealth()` - Health checks

### analyzeStream.js
- `analyzeStream(file, onLog)` - **Main analysis endpoint used by the UI**
- Streams Server-Sent Events (SSE) from `POST /analyze/stream`
- Parses log events and final result
- Strips emoji from backend messages for cleaner display

### chat.js
- `chatAsk(messages, context)` - Send chat message with conversation history
- Context includes: OCR text, interpretation, suggested title, IBCS check results

## State Management

No external state library (Redux/Zustand). All state is in `Homepage`:

```javascript
const [uploadedImage, setUploadedImage] = useState(null);
const [analysisResult, setAnalysisResult] = useState(null);
const [logs, setLogs] = useState([]);
const [loading, setLoading] = useState(false);
const [completing, setCompleting] = useState(false);
```

State flows down through props. Callbacks flow up:
- `UploadPanel` calls `onStreamStart`, `onStreamLog`, `onStreamFinish`
- `Homepage` updates state
- `TabsSection` and children re-render with new data

## Key Features

### Streaming Feedback
Users see real-time logs as the backend processes the image (YOLO detection, OCR extraction, LLM interpretation, etc.)

### Analysis Lock
While analysis is running:
- Upload panel is disabled
- User can't upload another image
- Browser warns if user tries to refresh/close tab
- Chat is locked until analysis succeeds

### Chat Context
The chatbot has full context of the analysis result:
- All detected text (OCR combined)
- LLM interpretation of the dashboard
- IBCS compliance check results
- Suggested title improvements

### Error Handling
If analysis fails:
- Error message is stored in `analysisResult.error`
- UI shows the error in results tab
- Chat remains locked
- User must upload a new image to try again

## Environment Configuration

The frontend expects the backend at `http://localhost:8000` by default.

Override via Vite environment variable:
```bash
VITE_API_BASE_URL=http://your-backend:8000 npm run dev
```

This is read in each API file:
```javascript
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
```

## Component Communication

```
Homepage (state owner)
├── UploadPanel
│   └── Callbacks: onStreamStart, onStreamLog, onStreamFinish
├── TabsSection
    ├── Props: analysisResult, logs, loading, completing, chatLocked
    ├── TitleSuggestion
    │   └── Props: analysisResult
    └── ChatBot
        └── Props: analysisResult
```

All components are functional components using React hooks (`useState`, `useEffect`, `useRef`, `useMemo`).

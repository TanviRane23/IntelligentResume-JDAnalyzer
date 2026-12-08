# Intelligent Resume and Job Description Analyzer - Frontend

This is the React frontend for the **Intelligent Resume and Job Description Analyzer** application, bootstrapped with Vite.

## Tech Stack
- **Framework**: React 19
- **Build Tool**: Vite
- **Routing**: React Router DOM (v7)
- **HTTP Client**: Axios
- **Styling**: Vanilla CSS3 Design System (Light Blue, White, Dark Gray)

## Directory Structure
```
frontend/
├── public/
├── src/
│   ├── assets/        # Static assets (images, icons, svgs)
│   ├── components/    # Reusable UI components
│   ├── context/       # React Context providers (auth, global state)
│   ├── hooks/         # Custom React hooks
│   ├── layouts/       # Application layout wrappers
│   ├── pages/         # Page-level components
│   ├── routes/        # Route declarations & navigation
│   ├── services/      # API communication (Axios instance)
│   ├── utils/         # Helper functions & utilities
│   ├── App.jsx        # Root component
│   ├── index.css      # Global design tokens and styles
│   └── main.jsx       # React application entry point
├── .env               # Local environment variables
├── .env.example       # Example environment template
├── package.json
└── vite.config.js
```

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Configuration
Ensure `.env` exists in the frontend folder with the backend API URL:
```env
VITE_API_BASE_URL=http://localhost:8080/api
```

### 3. Run Development Server
```bash
npm run dev
```
The application will be accessible at: `http://localhost:5173`

### 4. Build for Production
```bash
npm run build
```

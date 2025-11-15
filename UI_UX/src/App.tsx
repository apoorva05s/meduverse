import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FrontPage } from './components/FrontPage';
import { LoginPage } from './components/LoginPage';
import { Sidebar } from './components/Sidebar';
import { MobileNavigation } from './components/MobileNavigation';
import { Dashboard } from './components/Dashboard';
import { DigitalLibrary } from './components/DigitalLibrary';
import { FeedbackPage } from './components/FeedbackPage';
import { CaseGenerator } from './components/CaseGenerator';
import { ChatPage } from './components/ChatPage';
import { AnatomyPage } from './components/AnatomyPage';
import { DrugInteractions } from './components/DrugInteractions';
import { ProfilePage } from './components/ProfilePage';
import { AssessmentPage } from './components/AssessmentPage';
import { Toaster } from './components/ui/sonner';
import { useActivityTracker } from './hooks/useActivityTracker';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function Layout({ children }: { children: React.ReactNode }) {
  const { logout } = useAuth();
  // Track user activity for study hours
  useActivityTracker();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <MobileNavigation onLogout={logout} />
      <Sidebar onLogout={logout} currentPage="" onNavigate={() => {}} />
      <main className="flex-1 overflow-auto md:ml-64 pt-[73px] md:pt-0">
        <div className="w-full max-w-full">
          {children}
        </div>
      </main>
    </div>
  );
}

function DashboardWrapper() {
  const { user } = useAuth();
  return (
    <Dashboard
      userName={user?.name || 'User'}
      userEmail={user?.email || ''}
      onNavigate={(page) => {
        window.location.href = `/${page}`;
      }}
    />
  );
}

function ProfileWrapper() {
  const { user } = useAuth();
  return (
    <ProfilePage
      userName={user?.name || 'User'}
      userEmail={user?.email || ''}
    />
  );
}

function AssessmentRouteWrapper() {
  const location = useLocation();
  const state = location.state as any;
  
  // Debug logging
  console.log('AssessmentRouteWrapper - location.state:', state);
  console.log('AssessmentRouteWrapper - location.pathname:', location.pathname);
  
  const navigate = useNavigate();
  
  if (!state) {
    console.warn('No state found in location');
    return (
      <div className="p-8 bg-slate-50 min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Assessment Not Found</h2>
          <p className="text-slate-600 mb-6">
            No assessment data found. Please generate an assessment from a case in the Case Generator.
          </p>
          <button
            onClick={() => navigate('/case-generator')}
            className="bg-cyan-600 hover:bg-cyan-700 text-white px-6 py-2 rounded-lg"
          >
            Go to Case Generator
          </button>
        </div>
      </div>
    );
  }
  
  if (!state.caseId || !state.assessmentId || !state.questions) {
    console.warn('Missing required fields in state:', {
      hasCaseId: !!state.caseId,
      hasAssessmentId: !!state.assessmentId,
      hasQuestions: !!state.questions,
      questionsIsArray: Array.isArray(state.questions)
    });
    return (
      <div className="p-8 bg-slate-50 min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Invalid Assessment Data</h2>
          <p className="text-slate-600 mb-6">
            Missing required assessment information. Please generate an assessment from a case in the Case Generator.
          </p>
          <button
            onClick={() => navigate('/case-generator')}
            className="bg-cyan-600 hover:bg-cyan-700 text-white px-6 py-2 rounded-lg"
          >
            Go to Case Generator
          </button>
        </div>
      </div>
    );
  }
  
  if (!Array.isArray(state.questions) || state.questions.length === 0) {
    console.warn('Invalid questions array:', state.questions);
    return (
      <div className="p-8 bg-slate-50 min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">No Questions Found</h2>
          <p className="text-slate-600 mb-6">
            The assessment has no questions. Please generate a new assessment.
          </p>
          <button
            onClick={() => navigate('/case-generator')}
            className="bg-cyan-600 hover:bg-cyan-700 text-white px-6 py-2 rounded-lg"
          >
            Go to Case Generator
          </button>
        </div>
      </div>
    );
  }
  
  console.log('Rendering AssessmentPage with valid data');
  try {
    return (
      <AssessmentPage
        caseId={state.caseId}
        assessmentId={state.assessmentId}
        questions={state.questions}
        metadata={state.metadata}
      />
    );
  } catch (error) {
    console.error('Error rendering AssessmentPage:', error);
    return (
      <div className="p-8 bg-slate-50 min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Error Loading Assessment</h2>
          <p className="text-slate-600 mb-6">
            An error occurred while loading the assessment. Please try again.
          </p>
          <p className="text-sm text-slate-500 mb-4">{error instanceof Error ? error.message : 'Unknown error'}</p>
          <button
            onClick={() => navigate('/case-generator')}
            className="bg-cyan-600 hover:bg-cyan-700 text-white px-6 py-2 rounded-lg"
          >
            Go to Case Generator
          </button>
        </div>
      </div>
    );
  }
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<FrontPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Layout>
              <DashboardWrapper />
            </Layout>
          </ProtectedRoute>
        }
              />
      <Route
        path="/library"
        element={
          <ProtectedRoute>
            <Layout>
              <DigitalLibrary />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/case-generator"
        element={
          <ProtectedRoute>
            <Layout>
              <CaseGenerator />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/chat"
        element={
          <ProtectedRoute>
            <Layout>
              <ChatPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/anatomy"
        element={
          <ProtectedRoute>
            <Layout>
              <AnatomyPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/drug-interactions"
        element={
          <ProtectedRoute>
            <Layout>
              <DrugInteractions />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Layout>
              <ProfileWrapper />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/feedback"
        element={
          <ProtectedRoute>
            <Layout>
              <FeedbackPage />
            </Layout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/assessment"
        element={
          <ProtectedRoute>
            <Layout>
              <AssessmentRouteWrapper />
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      <Toaster />
      </BrowserRouter>
    </AuthProvider>
  );
}

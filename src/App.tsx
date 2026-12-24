import { AuthProvider } from '@/context/AuthContext';
import { useRouterPath } from '@/lib/router';
import HomePage from '@/pages/HomePage';
import LibraryPage from '@/pages/LibraryPage';
import CoursePage from '@/pages/CoursePage';
import DashboardPage from '@/pages/DashboardPage';
import AdminPage from '@/pages/AdminPage';
import AssistantPage from '@/pages/AssistantPage';
import VRStorePage from '@/pages/VRStorePage';
import MyFilesPage from '@/pages/MyFilesPage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { VRLobbyPage, VRExperiencePage } from '@/pages/VRExperiencePage';
import { LoginPage, RegisterPage } from '@/pages/AuthPages';

function Routes() {
  const path = useRouterPath().split('?')[0];

  switch (path) {
    case '/library':
      return <LibraryPage />;
    case '/course': {
      // course pages need the full path including query
      break;
    }
    case '/dashboard':
      return <DashboardPage />;
    case '/admin':
      return <AdminPage />;
    case '/assistant':
      return <AssistantPage />;
    case '/vr':
      return <VRLobbyPage />;
    case '/vr-store':
      return <VRStorePage />;
    case '/my-files':
      return <MyFilesPage />;
    case '/login':
      return <LoginPage />;
    case '/forgot-password':
      return <ForgotPasswordPage />;
    case '/register':
      return <RegisterPage />;
    case '/':
      return <HomePage />;
  }

  if (path.startsWith('/course/')) return <CoursePage />;
  if (path.startsWith('/vr/')) return <VRExperiencePage />;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cream-100">
      <h1 className="font-display text-6xl font-black text-navy-800">404</h1>
      <p className="text-navy-500">الصفحة غير موجودة</p>
      <a href="#/" className="btn-primary text-sm">
        العودة للرئيسية
      </a>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes />
    </AuthProvider>
  );
}

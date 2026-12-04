
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute, {
  getDefaultRouteForRole,
} from './components/ProtectedRoute';

import LoginPage from './modules/auth/LoginPage';
import WardenDashboard from './modules/analytics/WardenDashboard';
import StudentDashboard from './modules/students/StudentDashboard';
import StudentsDirectoryPage from './modules/students/StudentsDirectoryPage';
import RoomsPage from './modules/rooms/RoomsPage';
import FeesPage from './modules/fees/FeesPage';
import ComplaintsPage from './modules/complaints/ComplaintsPage';
import MessPage from './modules/mess/MessPage';
import QrScannerPage from './modules/attendance/QrScannerPage';
import VisitorManagementPage from './modules/visitors/VisitorManagementPage';

function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading CloudHostel...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Navigate
      to={getDefaultRouteForRole(user.role)}
      replace
    />
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/warden"
        element={
          <ProtectedRoute allowedRoles={['WARDEN', 'ADMIN']}>
            <WardenDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/students"
        element={
          <ProtectedRoute allowedRoles={['WARDEN', 'ADMIN']}>
            <StudentsDirectoryPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/rooms"
        element={
          <ProtectedRoute allowedRoles={['WARDEN', 'ADMIN']}>
            <RoomsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/fees"
        element={
          <ProtectedRoute allowedRoles={['STUDENT', 'WARDEN', 'ADMIN']}>
            <FeesPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/complaints"
        element={
          <ProtectedRoute allowedRoles={['STUDENT', 'WARDEN', 'ADMIN']}>
            <ComplaintsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/mess"
        element={
          <ProtectedRoute
            allowedRoles={['STUDENT', 'WARDEN', 'ADMIN', 'MESS_STAFF']}
          >
            <MessPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/scanner"
        element={
          <ProtectedRoute allowedRoles={['WARDEN', 'ADMIN']}>
            <QrScannerPage />
          </ProtectedRoute>
        }
      />

      {/* Visitor Management */}
      <Route
        path="/visitors"
        element={
          <ProtectedRoute allowedRoles={['STUDENT', 'WARDEN', 'ADMIN']}>
            <VisitorManagementPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import MainPage from './pages/MainPage';
import OrderPage from './pages/OrderPage';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import PurchasePage from './pages/PurchasePage';
import MenuManagementPage from './pages/MenuManagementPage';
import PublicMenuPage from './pages/PublicMenuPage';
import DailyClosingPage from './pages/DailyClosingPage';

function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function RequireAdmin({ children }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role !== 'ADMIN') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<AdminLogin />} />
            <Route path="/admin/login" element={<Navigate to="/login" replace />} />
          <Route path="/menu" element={<PublicMenuPage />} />
            <Route
              path="/"
              element={
                <RequireAuth>
                  <MainPage />
                </RequireAuth>
              }
            />
            <Route
              path="/order/:tableNumber"
              element={
                <RequireAuth>
                  <OrderPage />
                </RequireAuth>
              }
            />
            <Route
              path="/purchases"
              element={
                <RequireAuth>
                  <PurchasePage />
                </RequireAuth>
              }
            />
            <Route
              path="/menu-management"
              element={
                <RequireAuth>
                  <MenuManagementPage />
                </RequireAuth>
              }
            />
            <Route
              path="/daily-closing"
              element={
                <RequireAuth>
                  <DailyClosingPage />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/dashboard"
              element={
                <RequireAdmin>
                  <AdminDashboard />
                </RequireAdmin>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}


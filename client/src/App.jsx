import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Layout/Navbar';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import Inbox from './components/Messages/Inbox';
import SendMessage from './components/Messages/SendMessage';
import SentMessages from './components/Messages/SentMessages';
import BlockchainExplorer from './components/Blockchain/BlockchainExplorer';
import TamperDashboard from './components/Verify/TamperDashboard';
import Settings from './components/Settings/Settings';
import GroupList from './components/Groups/GroupList';
import GroupChat from './components/Groups/GroupChat';
import ProtectedRoute from './components/common/ProtectedRoute';

function App() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="app-wrapper">
        <div className="loading-spinner" style={{ minHeight: '100vh' }}>
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-wrapper">
      <Navbar />
      <Routes>
        {/* Public Routes */}
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/inbox" /> : <Login />}
        />
        <Route
          path="/register"
          element={isAuthenticated ? <Navigate to="/inbox" /> : <Register />}
        />

        {/* Protected Routes */}
        <Route
          path="/inbox"
          element={
            <ProtectedRoute>
              <Inbox />
            </ProtectedRoute>
          }
        />
        <Route
          path="/send"
          element={
            <ProtectedRoute>
              <SendMessage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sent"
          element={
            <ProtectedRoute>
              <SentMessages />
            </ProtectedRoute>
          }
        />
        <Route
          path="/blockchain"
          element={
            <ProtectedRoute>
              <BlockchainExplorer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/verify"
          element={
            <ProtectedRoute>
              <TamperDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/verify/:messageId"
          element={
            <ProtectedRoute>
              <TamperDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/groups"
          element={
            <ProtectedRoute>
              <GroupList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/groups/:id"
          element={
            <ProtectedRoute>
              <GroupChat />
            </ProtectedRoute>
          }
        />

        {/* Default redirect */}
        <Route
          path="*"
          element={<Navigate to={isAuthenticated ? '/inbox' : '/login'} />}
        />
      </Routes>
    </div>
  );
}

export default App;

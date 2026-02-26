import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute({ children }) {
    const { isAuthenticated, loading } = useAuth();
    if (loading) return <div className="spinner" style={{ marginTop: '40vh' }} />;
    return isAuthenticated ? children : <Navigate to="/login" replace />;
}

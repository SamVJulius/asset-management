import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import * as api from '../services/api';
import toast from 'react-hot-toast';

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ username: '', org: 'manufacturer' });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const data = await api.login(form.username, form.org);
            login(data.token, { username: data.user.username, org: data.user.org });
            toast.success('Welcome back!');
            navigate('/dashboard');
        } catch (err) {
            toast.error(err?.response?.data?.error || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-logo">
                    <div className="auth-logo-icon">⛓</div>
                    <div>
                        <div className="auth-logo-text">ChainTrack</div>
                        <div className="auth-logo-sub" style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Asset Supply Chain</div>
                    </div>
                </div>

                <h1 className="auth-title">Sign in</h1>
                <p className="auth-subtitle">Access your organization's supply chain dashboard.</p>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Username</label>
                        <input
                            className="form-input"
                            placeholder="e.g. alice"
                            value={form.username}
                            onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                            required
                            autoFocus
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Organization</label>
                        <select
                            className="form-select"
                            value={form.org}
                            onChange={e => setForm(f => ({ ...f, org: e.target.value }))}
                        >
                            <option value="manufacturer">🏭 Manufacturer</option>
                            <option value="distributor">🚚 Distributor</option>
                            <option value="client">🏪 Client</option>
                            <option value="auditor">🔍 Auditor</option>
                        </select>
                    </div>

                    <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading}>
                        {loading ? 'Signing in…' : 'Sign in →'}
                    </button>
                </form>

                <div className="auth-footer">
                    Don't have an account?{' '}
                    <Link to="/register">Register</Link>
                </div>
            </div>
        </div>
    );
}

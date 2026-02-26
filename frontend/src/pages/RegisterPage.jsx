import { useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../services/api';
import toast from 'react-hot-toast';

export default function RegisterPage() {
    const [form, setForm] = useState({ username: '', org: 'manufacturer' });
    const [loading, setLoading] = useState(false);
    const [done, setDone] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.registerUser(form.username, form.org);
            toast.success(`User "${form.username}" registered!`);
            setDone(true);
        } catch (err) {
            toast.error(err?.response?.data?.error || 'Registration failed');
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

                <h1 className="auth-title">Create account</h1>
                <p className="auth-subtitle">Register a new identity on the Fabric network.</p>

                {done ? (
                    <div className="alert alert-success">
                        ✓ Account created successfully! You can now{' '}
                        <Link to="/login">sign in</Link>.
                    </div>
                ) : (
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
                            <label className="form-label">Organization / Role</label>
                            <select
                                className="form-select"
                                value={form.org}
                                onChange={e => setForm(f => ({ ...f, org: e.target.value }))}
                            >
                                <option value="manufacturer">🏭 Manufacturer — create & dispatch assets</option>
                                <option value="distributor">🚚 Distributor — handle transit</option>
                                <option value="client">🏪 Client — receive & confirm delivery</option>
                                <option value="auditor">🔍 Auditor — read-only access</option>
                            </select>
                        </div>

                        <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading}>
                            {loading ? 'Creating account…' : 'Register →'}
                        </button>
                    </form>
                )}

                <div className="auth-footer">
                    Already have an account?{' '}
                    <Link to="/login">Sign in</Link>
                </div>
            </div>
        </div>
    );
}

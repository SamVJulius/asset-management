import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { RoleBadge } from '../components/StatusBadge';
import toast from 'react-hot-toast';

const ROLE_INFO = {
    manufacturer: {
        icon: '🏭',
        desc: 'Create new assets on the ledger and dispatch them to the supply chain.',
        permissions: ['Create Assets', 'Dispatch Assets', 'Update Asset Details', 'Delete Assets'],
    },
    distributor: {
        icon: '🚚',
        desc: 'Manage the transit phase of assets — automatically takes ownership when marking in-transit.',
        permissions: ['Mark Assets In-Transit'],
    },
    client: {
        icon: '🏪',
        desc: 'Receive assets at the end of the supply chain. Can confirm delivery, reject, or return assets.',
        permissions: ['Confirm Delivery', 'Reject Assets', 'Return Assets'],
    },
    auditor: {
        icon: '🔍',
        desc: 'Read-only access to all assets and their history for compliance and audit purposes.',
        permissions: ['View All Assets', 'View Asset History', 'Run Queries'],
    },
};

export default function ProfilePage() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        toast.success('Signed out');
        navigate('/login');
    };

    const role = user?.org?.toLowerCase();
    const info = ROLE_INFO[role] || {};
    const initials = user?.username?.slice(0, 2).toUpperCase() || '??';

    return (
        <div style={{ maxWidth: 700 }}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Profile</h1>
                    <p className="page-subtitle">Your account and role information.</p>
                </div>
            </div>

            {/* Identity Card */}
            <div className="card" style={{ marginBottom: 16, textAlign: 'center', padding: '40px 24px' }}>
                <div className="profile-avatar" style={{ margin: '0 auto 16px' }}>{initials}</div>
                <h2 style={{ marginBottom: 6, color: 'var(--text-primary)' }}>{user?.username}</h2>
                <div style={{ marginBottom: 16 }}><RoleBadge org={user?.org} /></div>
                <p style={{ maxWidth: 400, margin: '0 auto', fontSize: '0.9rem' }}>{info.desc}</p>
            </div>

            {/* Details */}
            <div className="card" style={{ marginBottom: 16 }}>
                <div className="card-header"><span className="card-title">Account Details</span></div>
                <div className="detail-grid">
                    {[
                        { label: 'Username', value: user?.username, mono: true },
                        { label: 'Organization', value: user?.org },
                        { label: 'MSP ID', value: `${user?.org}MSP`.replace(/^(.)/, c => c.toUpperCase()), mono: true },
                        { label: 'Role Icon', value: info.icon },
                    ].map(({ label, value, mono }) => (
                        <div key={label} className="detail-item">
                            <div className="detail-label">{label}</div>
                            <div className={`detail-value${mono ? ' mono' : ''}`}>{value || '—'}</div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Permissions */}
            <div className="card" style={{ marginBottom: 16 }}>
                <div className="card-header"><span className="card-title">Role Permissions</span></div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {(info.permissions || []).map(p => (
                        <span key={p} className="alert alert-info" style={{ margin: 0, padding: '4px 12px' }}>✓ {p}</span>
                    ))}
                </div>
            </div>

            {/* Actions */}
            <div className="card">
                <div className="card-header"><span className="card-title">Actions</span></div>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>← Back to Dashboard</button>
                    <a
                        href={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/asset/api-docs`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary"
                    >
                        📖 API Docs
                    </a>
                    <button className="btn btn-danger" onClick={handleLogout}>Sign Out</button>
                </div>
            </div>
        </div>
    );
}

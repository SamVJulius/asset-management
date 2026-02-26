import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { RoleBadge } from './StatusBadge';

const NAV_LINKS = [
    { to: '/dashboard', icon: '▦', label: 'Dashboard' },
    { to: '/queries', icon: '🔍', label: 'Queries' },
    { to: '/profile', icon: '👤', label: 'Profile' },
];

const MFG_LINKS = [
    { to: '/assets/new', icon: '＋', label: 'Create Asset' },
];

export function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const initials = user?.username?.slice(0, 2).toUpperCase() || '??';

    return (
        <>
            {/* Mobile hamburger */}
            <button className="hamburger" onClick={() => setOpen(o => !o)}>☰</button>

            <nav className={`navbar${open ? ' open' : ''}`}>
                {/* Logo */}
                <div className="navbar-logo">
                    <div className="navbar-logo-icon">⛓</div>
                    <div>
                        <div className="navbar-logo-text">ChainTrack</div>
                        <div className="navbar-logo-sub">Supply Chain</div>
                    </div>
                </div>

                {/* Nav items */}
                <div className="navbar-nav">
                    <div className="navbar-section-label">Navigation</div>
                    {NAV_LINKS.map(({ to, icon, label }) => (
                        <NavLink
                            key={to}
                            to={to}
                            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                            onClick={() => setOpen(false)}
                        >
                            <span className="nav-link-icon">{icon}</span>
                            {label}
                        </NavLink>
                    ))}

                    {user?.org?.toLowerCase() === 'manufacturer' && (
                        <>
                            <div className="navbar-section-label" style={{ marginTop: 12 }}>Actions</div>
                            {MFG_LINKS.map(({ to, icon, label }) => (
                                <NavLink
                                    key={to}
                                    to={to}
                                    className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                                    onClick={() => setOpen(false)}
                                >
                                    <span className="nav-link-icon">{icon}</span>
                                    {label}
                                </NavLink>
                            ))}
                        </>
                    )}
                </div>

                {/* User footer */}
                <div className="navbar-footer">
                    <div className="navbar-user" style={{ marginBottom: 8 }}>
                        <div className="navbar-avatar">{initials}</div>
                        <div style={{ minWidth: 0 }}>
                            <div className="navbar-user-name">{user?.username}</div>
                            <div className="navbar-user-org">{user?.org}</div>
                        </div>
                    </div>
                    <button className="btn btn-secondary btn-full btn-sm" onClick={handleLogout}>
                        Sign Out
                    </button>
                </div>
            </nav>
        </>
    );
}

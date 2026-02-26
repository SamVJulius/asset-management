import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AssetTable } from '../components/AssetTable';
import { StatusBadge } from '../components/StatusBadge';
import * as api from '../services/api';
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from 'recharts';

const STATUS_COLORS = {
    CREATED: '#60a5fa',
    DISPATCHED: '#fbbf24',
    IN_TRANSIT: '#f97316',
    DELIVERED: '#34d399',
    REJECTED: '#f87171',
    RETURNED: '#a78bfa',
};

const ALL_STATUSES = ['CREATED', 'DISPATCHED', 'IN_TRANSIT', 'DELIVERED', 'REJECTED', 'RETURNED'];

export default function DashboardPage() {
    const { user } = useAuth();
    const [assets, setAssets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('ALL');

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const data = await api.getAllAssets();
            setAssets(Array.isArray(data) ? data : []);
        } catch {
            setAssets([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const counts = ALL_STATUSES.reduce((acc, s) => {
        acc[s] = assets.filter(a => a.Status === s).length;
        return acc;
    }, {});

    const chartData = ALL_STATUSES.map(s => ({ status: s.replace('_', ' '), count: counts[s], key: s }));

    const filtered = filter === 'ALL' ? assets : assets.filter(a => a.Status === filter);

    return (
        <div>
            {/* Header */}
            <div className="page-header">
                <div>
                    <h1 className="page-title">Dashboard</h1>
                    <p className="page-subtitle">
                        Welcome back, <strong style={{ color: 'var(--text-primary)' }}>{user?.username}</strong> ·{' '}
                        <span style={{ color: 'var(--text-muted)' }}>{user?.org}</span>
                    </p>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                    <button className="btn btn-secondary btn-sm" onClick={load}>↻ Refresh</button>
                    {user?.org?.toLowerCase() === 'manufacturer' && (
                        <Link to="/assets/new" className="btn btn-primary btn-sm">+ Create Asset</Link>
                    )}
                </div>
            </div>

            {/* Stat Cards */}
            <div className="stat-grid">
                {[
                    { label: 'Total Assets', value: assets.length, icon: '📦', sub: 'on ledger' },
                    { label: 'Created', value: counts.CREATED, icon: '🆕', sub: 'awaiting dispatch' },
                    { label: 'In Transit', value: counts.IN_TRANSIT, icon: '🚚', sub: 'in motion' },
                    { label: 'Delivered', value: counts.DELIVERED, icon: '✅', sub: 'completed' },
                    { label: 'Rejected', value: counts.REJECTED, icon: '❌', sub: 'need action' },
                ].map(({ label, value, icon, sub }) => (
                    <div key={label} className="stat-card">
                        <div className="stat-card-icon">{icon}</div>
                        <div className="stat-card-label">{label}</div>
                        <div className="stat-card-value">{loading ? '—' : value}</div>
                        <div className="stat-card-sub">{sub}</div>
                    </div>
                ))}
            </div>

            {/* Chart + Table */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16, marginBottom: 20 }}>
                {/* Bar Chart */}
                <div className="card">
                    <div className="card-header">
                        <span className="card-title">Assets by Status</span>
                    </div>
                    <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 5 }}>
                            <XAxis dataKey="status" tick={{ fill: '#4d638a', fontSize: 10 }} />
                            <YAxis tick={{ fill: '#4d638a', fontSize: 11 }} allowDecimals={false} />
                            <Tooltip
                                contentStyle={{ background: '#111f38', border: '1px solid #1e2d4a', borderRadius: 8, fontSize: 12 }}
                                labelStyle={{ color: '#e8edf8' }}
                                cursor={{ fill: 'rgba(79,142,247,0.06)' }}
                            />
                            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                                {chartData.map((entry) => (
                                    <Cell key={entry.key} fill={STATUS_COLORS[entry.key]} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Recent panel placeholder */}
                <div className="card">
                    <div className="card-header">
                        <span className="card-title">Quick Status Breakdown</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {ALL_STATUSES.map(s => (
                            <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
                                <StatusBadge status={s} />
                                <div style={{ flex: 1, height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
                                    <div style={{
                                        height: '100%',
                                        width: assets.length ? `${(counts[s] / assets.length) * 100}%` : '0%',
                                        background: STATUS_COLORS[s],
                                        borderRadius: 2,
                                        transition: 'width 0.6s ease'
                                    }} />
                                </div>
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', minWidth: 20, textAlign: 'right' }}>
                                    {counts[s]}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Assets Table */}
            <div className="card">
                <div className="card-header">
                    <span className="card-title">All Assets</span>
                    {/* Status filter tabs */}
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {['ALL', ...ALL_STATUSES].map(s => (
                            <button
                                key={s}
                                className={`btn btn-sm ${filter === s ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setFilter(s)}
                                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                            >
                                {s === 'IN_TRANSIT' ? 'IN TRANSIT' : s}
                            </button>
                        ))}
                    </div>
                </div>
                <AssetTable assets={filtered} loading={loading} />
            </div>
        </div>
    );
}

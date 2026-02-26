import { useNavigate } from 'react-router-dom';
import { StatusBadge } from './StatusBadge';

export function AssetTable({ assets, loading }) {
    const navigate = useNavigate();

    if (loading) return <div className="spinner" />;

    if (!assets || assets.length === 0) {
        return (
            <div className="empty-state">
                <div className="empty-state-icon">📦</div>
                <div className="empty-state-title">No assets found</div>
                <div className="empty-state-desc">Assets will appear here once created.</div>
            </div>
        );
    }

    return (
        <div className="table-wrapper">
            <table className="table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Qty</th>
                        <th>Owner Org</th>
                        <th>Status</th>
                        <th>Last Updated</th>
                    </tr>
                </thead>
                <tbody>
                    {assets.map((a) => (
                        <tr key={a.ID} onClick={() => navigate(`/assets/${a.ID}`)}>
                            <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{a.Name}</td>
                            <td>{a.Quantity}</td>
                            <td style={{ color: 'var(--text-secondary)' }}>{a.OwnerOrg}</td>
                            <td><StatusBadge status={a.Status} /></td>
                            <td style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                                {a.LastUpdatedAt ? new Date(a.LastUpdatedAt).toLocaleString() : '—'}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

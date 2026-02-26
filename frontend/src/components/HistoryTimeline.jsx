import { StatusBadge } from './StatusBadge';

export function HistoryTimeline({ records, loading }) {
    if (loading) return <div className="spinner" />;
    if (!records || records.length === 0)
        return (
            <div className="empty-state">
                <div className="empty-state-icon">🕐</div>
                <div className="empty-state-title">No history available</div>
            </div>
        );

    return (
        <div className="timeline">
            {[...records].reverse().map((r, i) => (
                <div key={r.TxID || i} className="timeline-item">
                    <div className={`timeline-dot${r.IsDelete ? ' delete' : ''}`} />
                    <div className="timeline-time">
                        {r.Timestamp ? new Date(r.Timestamp).toLocaleString() : 'Unknown time'}
                    </div>
                    <div className="timeline-txid">
                        TX: {r.TxID ? `${r.TxID.slice(0, 20)}…` : 'N/A'}
                    </div>
                    {r.IsDelete ? (
                        <div className="timeline-card" style={{ color: 'var(--status-rejected)', fontSize: '0.875rem' }}>
                            🗑 Asset deleted
                        </div>
                    ) : r.Value ? (
                        <div className="timeline-card">
                            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                                <StatusBadge status={r.Value.Status} />
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
                                    Owner: <span style={{ color: 'var(--text-secondary)' }}>{r.Value.OwnerOrg}</span>
                                </span>
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
                                    Qty: <span style={{ color: 'var(--text-secondary)' }}>{r.Value.Quantity}</span>
                                </span>
                            </div>
                        </div>
                    ) : null}
                </div>
            ))}
        </div>
    );
}

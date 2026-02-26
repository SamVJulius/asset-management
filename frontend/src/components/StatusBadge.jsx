export function StatusBadge({ status }) {
    const map = {
        CREATED: { cls: 'badge-created', dot: '#60a5fa', label: 'CREATED' },
        DISPATCHED: { cls: 'badge-dispatched', dot: '#fbbf24', label: 'DISPATCHED' },
        IN_TRANSIT: { cls: 'badge-transit', dot: '#f97316', label: 'IN TRANSIT' },
        DELIVERED: { cls: 'badge-delivered', dot: '#34d399', label: 'DELIVERED' },
        REJECTED: { cls: 'badge-rejected', dot: '#f87171', label: 'REJECTED' },
        RETURNED: { cls: 'badge-returned', dot: '#a78bfa', label: 'RETURNED' },
    };
    const cfg = map[status] || { cls: '', dot: '#6b7280', label: status };
    return (
        <span className={`badge ${cfg.cls}`}>
            <span className="badge-dot" style={{ background: cfg.dot }} />
            {cfg.label}
        </span>
    );
}

export function RoleBadge({ org }) {
    const cls = `badge badge-role-${org?.toLowerCase()}`;
    const icons = { manufacturer: '🏭', distributor: '🚚', client: '🏪', auditor: '🔍' };
    return <span className={cls}>{icons[org?.toLowerCase()] || '👤'} {org}</span>;
}

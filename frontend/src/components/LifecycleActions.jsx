import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import * as api from '../services/api';
import toast from 'react-hot-toast';

export function LifecycleActions({ asset, onSuccess }) {
    const { user } = useAuth();
    const [loading, setLoading] = useState(null);

    if (!asset || !user) return null;

    const org = user.org?.toLowerCase();
    const status = asset.Status;

    const run = async (label, apiFn) => {
        setLoading(label);
        try {
            await apiFn(asset.ID);
            toast.success(`${label} successful!`);
            onSuccess?.();
        } catch (err) {
            toast.error(err?.response?.data?.error || `${label} failed`);
        } finally {
            setLoading(null);
        }
    };

    const btn = (label, cls, apiFn) => (
        <button
            key={label}
            className={`btn ${cls}`}
            disabled={loading !== null}
            onClick={() => run(label, apiFn)}
        >
            {loading === label ? '...' : label}
        </button>
    );

    const actions = [];

    if (org === 'manufacturer' && status === 'CREATED')
        actions.push(btn('Dispatch', 'btn-warning', api.dispatchAsset));

    if (org === 'distributor' && status === 'DISPATCHED')
        actions.push(btn('Mark In-Transit', 'btn-warning', api.markInTransit));

    if (org === 'client' && status === 'IN_TRANSIT')
        actions.push(btn('Confirm Delivery', 'btn-success', api.markDelivered));

    if (org === 'client' && (status === 'DISPATCHED' || status === 'IN_TRANSIT'))
        actions.push(btn('Reject Asset', 'btn-danger', api.rejectAsset));

    if (org === 'client' && status === 'REJECTED')
        actions.push(btn('Return to Manufacturer', 'btn-purple', api.returnAsset));

    if (actions.length === 0)
        return (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                No actions available for your role at this stage.
            </p>
        );

    return <div className="action-panel">{actions}</div>;
}

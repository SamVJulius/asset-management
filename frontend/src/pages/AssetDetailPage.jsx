import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { LifecycleActions } from '../components/LifecycleActions';
import { HistoryTimeline } from '../components/HistoryTimeline';
import * as api from '../services/api';
import toast from 'react-hot-toast';

export default function AssetDetailPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [asset, setAsset] = useState(null);
    const [history, setHistory] = useState([]);
    const [loadingAsset, setLoadingAsset] = useState(true);
    const [loadingHistory, setLoadingHistory] = useState(true);
    const [deleting, setDeleting] = useState(false);
    const [tab, setTab] = useState('details');

    const loadAsset = useCallback(async () => {
        setLoadingAsset(true);
        try {
            const data = await api.getAsset(id);
            setAsset(data);
        } catch (err) {
            toast.error('Asset not found');
            navigate('/dashboard');
        } finally {
            setLoadingAsset(false);
        }
    }, [id, navigate]);

    const loadHistory = useCallback(async () => {
        setLoadingHistory(true);
        try {
            const data = await api.getAssetHistory(id);
            setHistory(Array.isArray(data) ? data : []);
        } catch {
            setHistory([]);
        } finally {
            setLoadingHistory(false);
        }
    }, [id]);

    useEffect(() => { loadAsset(); loadHistory(); }, [loadAsset, loadHistory]);

    const handleDelete = async () => {
        if (!window.confirm(`Delete asset "${id}"? This cannot be undone.`)) return;
        setDeleting(true);
        try {
            await api.deleteAsset(id);
            toast.success('Asset deleted');
            navigate('/dashboard');
        } catch (err) {
            toast.error(err?.response?.data?.error || 'Delete failed');
            setDeleting(false);
        }
    };

    if (loadingAsset) return <div className="spinner" style={{ marginTop: '20vh' }} />;
    if (!asset) return null;

    const isManufacturer = user?.org?.toLowerCase() === 'manufacturer';

    const fields = [
        { label: 'Name', value: asset.Name },
        { label: 'Description', value: asset.Description },
        { label: 'Quantity', value: asset.Quantity },
        { label: 'Owner Org', value: asset.OwnerOrg },
        { label: 'Created By', value: asset.CreatedBy },
        { label: 'Created At', value: asset.CreatedAt ? new Date(asset.CreatedAt).toLocaleString() : '—' },
        { label: 'Last Updated', value: asset.LastUpdatedAt ? new Date(asset.LastUpdatedAt).toLocaleString() : '—' },
    ];

    return (
        <div>
            {/* Header */}
            <div className="page-header">
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/dashboard')}>← Back</button>
                        <StatusBadge status={asset.Status} />
                    </div>
                    <h1 className="page-title">{asset.Name}</h1>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => { loadAsset(); loadHistory(); }}>↻ Refresh</button>
                    {isManufacturer && (
                        <button className="btn btn-danger btn-sm" onClick={handleDelete} disabled={deleting}>
                            {deleting ? '…' : '🗑 Delete'}
                        </button>
                    )}
                </div>
            </div>

            {/* Lifecycle Actions */}
            <div className="card" style={{ marginBottom: 16 }}>
                <div className="card-header">
                    <span className="card-title">⚡ Available Actions</span>
                </div>
                <LifecycleActions asset={asset} onSuccess={() => { loadAsset(); loadHistory(); }} />
            </div>

            {/* Tabs */}
            <div className="tabs">
                <button className={`tab-btn${tab === 'details' ? ' active' : ''}`} onClick={() => setTab('details')}>Details</button>
                <button className={`tab-btn${tab === 'history' ? ' active' : ''}`} onClick={() => setTab('history')}>
                    History ({history.length})
                </button>
            </div>

            {tab === 'details' && (
                <div className="card">
                    <div className="detail-grid">
                        {fields.map(({ label, value, mono }) => (
                            <div key={label} className="detail-item">
                                <div className="detail-label">{label}</div>
                                <div className={`detail-value${mono ? ' mono' : ''}`}>{String(value ?? '—')}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {tab === 'history' && (
                <div className="card">
                    <div className="card-header">
                        <span className="card-title">Transaction History</span>
                    </div>
                    <HistoryTimeline records={history} loading={loadingHistory} />
                </div>
            )}
        </div>
    );
}

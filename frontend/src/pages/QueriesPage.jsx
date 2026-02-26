import { useState } from 'react';
import { AssetTable } from '../components/AssetTable';
import * as api from '../services/api';
import toast from 'react-hot-toast';

const ORGS = ['ManufacturerMSP', 'DistributorMSP', 'ClientMSP', 'AuditorMSP'];
const STATUSES = ['CREATED', 'DISPATCHED', 'IN_TRANSIT', 'DELIVERED', 'REJECTED', 'RETURNED'];

export default function QueriesPage() {
    const [tab, setTab] = useState('owner');

    // By Owner state
    const [owner, setOwner] = useState('ManufacturerMSP');
    const [ownerResults, setOwnerResults] = useState([]);
    const [ownerLoading, setOwnerLoading] = useState(false);
    const [ownerQueried, setOwnerQueried] = useState(false);

    // By Status state
    const [status, setStatus] = useState('CREATED');
    const [statusResults, setStatusResults] = useState([]);
    const [statusLoading, setStatusLoading] = useState(false);
    const [statusQueried, setStatusQueried] = useState(false);

    const searchByOwner = async (e) => {
        e.preventDefault();
        setOwnerLoading(true);
        setOwnerQueried(true);
        try {
            const data = await api.queryByOwner(owner);
            setOwnerResults(Array.isArray(data) ? data : []);
        } catch (err) {
            toast.error(err?.response?.data?.error || 'Query failed');
            setOwnerResults([]);
        } finally {
            setOwnerLoading(false);
        }
    };

    const searchByStatus = async (e) => {
        e.preventDefault();
        setStatusLoading(true);
        setStatusQueried(true);
        try {
            const data = await api.queryByStatus(status);
            setStatusResults(Array.isArray(data) ? data : []);
        } catch (err) {
            toast.error(err?.response?.data?.error || 'Query failed');
            setStatusResults([]);
        } finally {
            setStatusLoading(false);
        }
    };

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Queries</h1>
                    <p className="page-subtitle">Filter assets by owner organization or supply chain status.</p>
                </div>
            </div>

            <div className="tabs">
                <button className={`tab-btn${tab === 'owner' ? ' active' : ''}`} onClick={() => setTab('owner')}>By Owner</button>
                <button className={`tab-btn${tab === 'status' ? ' active' : ''}`} onClick={() => setTab('status')}>By Status</button>
            </div>

            {/* ── By Owner ── */}
            {tab === 'owner' && (
                <div>
                    <div className="card" style={{ marginBottom: 16 }}>
                        <form onSubmit={searchByOwner} style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                            <div className="form-group" style={{ margin: 0, flex: 1, minWidth: 200 }}>
                                <label className="form-label">Owner Organization</label>
                                <select className="form-select" value={owner} onChange={e => setOwner(e.target.value)}>
                                    {ORGS.map(o => <option key={o} value={o}>{o}</option>)}
                                </select>
                            </div>
                            <button type="submit" className="btn btn-primary" disabled={ownerLoading}>
                                {ownerLoading ? 'Searching…' : '🔍 Search'}
                            </button>
                        </form>
                    </div>

                    {ownerQueried && (
                        <div className="card">
                            <div className="card-header">
                                <span className="card-title">
                                    Results for <span style={{ color: 'var(--accent)' }}>{owner}</span>
                                    {!ownerLoading && (
                                        <span style={{ color: 'var(--text-muted)', marginLeft: 8, fontWeight: 400 }}>
                                            ({ownerResults.length} asset{ownerResults.length !== 1 ? 's' : ''})
                                        </span>
                                    )}
                                </span>
                            </div>
                            <AssetTable assets={ownerResults} loading={ownerLoading} />
                        </div>
                    )}
                </div>
            )}

            {/* ── By Status ── */}
            {tab === 'status' && (
                <div>
                    <div className="card" style={{ marginBottom: 16 }}>
                        <form onSubmit={searchByStatus} style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                            <div className="form-group" style={{ margin: 0, flex: 1, minWidth: 200 }}>
                                <label className="form-label">Status</label>
                                <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
                                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                            </div>
                            <button type="submit" className="btn btn-primary" disabled={statusLoading}>
                                {statusLoading ? 'Searching…' : '🔍 Search'}
                            </button>
                        </form>
                    </div>

                    {statusQueried && (
                        <div className="card">
                            <div className="card-header">
                                <span className="card-title">
                                    Assets with status{' '}
                                    <span style={{ color: 'var(--accent)' }}>{status}</span>
                                    {!statusLoading && (
                                        <span style={{ color: 'var(--text-muted)', marginLeft: 8, fontWeight: 400 }}>
                                            ({statusResults.length} asset{statusResults.length !== 1 ? 's' : ''})
                                        </span>
                                    )}
                                </span>
                            </div>
                            <AssetTable assets={statusResults} loading={statusLoading} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

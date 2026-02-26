import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as api from '../services/api';
import toast from 'react-hot-toast';

export default function CreateAssetPage() {
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: '', description: '', quantity: '' });
    const [loading, setLoading] = useState(false);

    const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (Number(form.quantity) <= 0) {
            toast.error('Quantity must be greater than 0');
            return;
        }
        setLoading(true);
        try {
            const response = await api.createAsset({ ...form, quantity: Number(form.quantity) });
            toast.success('Asset created successfully!');
            navigate(`/assets/${response.id}`);
        } catch (err) {
            toast.error(err?.response?.data?.error || 'Creation failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: 600 }}>
            <div className="page-header">
                <div>
                    <button className="btn btn-secondary btn-sm" onClick={() => navigate('/dashboard')} style={{ marginBottom: 10 }}>← Back</button>
                    <h1 className="page-title">Create Asset</h1>
                    <p className="page-subtitle">Register a new asset on the ledger.</p>
                </div>
            </div>

            <div className="card">
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Name <span style={{ color: 'var(--status-rejected)' }}>*</span></label>
                        <input
                            className="form-input"
                            placeholder="e.g. Industrial Engine V8"
                            value={form.name}
                            onChange={set('name')}
                            required
                            autoFocus
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Description <span style={{ color: 'var(--status-rejected)' }}>*</span></label>
                        <textarea
                            className="form-textarea"
                            placeholder="Provide a detailed description of this asset…"
                            value={form.description}
                            onChange={set('description')}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Quantity <span style={{ color: 'var(--status-rejected)' }}>*</span></label>
                        <input
                            className="form-input"
                            type="number"
                            min="1"
                            placeholder="e.g. 10"
                            value={form.quantity}
                            onChange={set('quantity')}
                            required
                        />
                    </div>

                    <hr className="divider" />

                    <div style={{ display: 'flex', gap: 10 }}>
                        <button type="submit" className="btn btn-primary" disabled={loading}>
                            {loading ? 'Creating…' : '+ Create Asset'}
                        </button>
                        <button type="button" className="btn btn-secondary" onClick={() => navigate('/dashboard')}>
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

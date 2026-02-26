'use strict';

const { query, invoke } = require('../services/fabricService');
const { registerUser } = require('../scripts/registerUser');
const { enrollAdmin } = require('../scripts/enrollAdmin');

// ── Helper ────────────────────────────────────────────────────────────────────

// Helper removed - identity now comes from req.user middleware

function handleError(res, err) {
    console.error('❌ Error:', err.message);
    const message = err.message || 'Unexpected error';
    if (message.includes('unauthorized')) return res.status(403).json({ error: message });
    if (message.includes('does not exist')) return res.status(404).json({ error: message });
    if (message.includes('already exists')) return res.status(409).json({ error: message });
    return res.status(500).json({ error: message });
}

// ── Identity Management ────────────────────────────────────────────────────────

exports.enrollAdminHandler = async (req, res) => {
    try {
        const { org } = req.body;
        if (!org) return res.status(400).json({ error: '"org" is required' });
        await enrollAdmin(org);
        res.json({ message: `Admin enrolled for org: ${org}` });
    } catch (err) { handleError(res, err); }
};

exports.registerUserHandler = async (req, res) => {
    try {
        const { username, org } = req.body;
        if (!username || !org) return res.status(400).json({ error: '"username" and "org" are required' });
        const result = await registerUser(username, org);
        if (!result.success) return res.status(400).json(result);
        res.status(201).json(result);
    } catch (err) { handleError(res, err); }
};

const crypto = require('crypto');

// ── Asset CRUD ────────────────────────────────────────────────────────────────

exports.createAsset = async (req, res) => {
    try {
        const { username, org } = req.user;
        const { name, description, quantity } = req.body;

        if (!name || !description || quantity == null) {
            return res.status(400).json({ error: 'name, description, and quantity are required' });
        }

        // Generate a unique asset ID automatically
        const id = `asset-${crypto.randomUUID()}`;

        await invoke(username, org, 'CreateAsset', id, name, description, String(quantity));
        res.status(201).json({
            message: `Asset ${id} created successfully`,
            id: id
        });
    } catch (err) { handleError(res, err); }
};

exports.readAsset = async (req, res) => {
    try {
        const { username, org } = req.user;
        const asset = await query(username, org, 'ReadAsset', req.params.id);
        res.json(asset);
    } catch (err) { handleError(res, err); }
};

exports.updateAsset = async (req, res) => {
    try {
        const { username, org } = req.user;
        const { name, description, quantity } = req.body;
        if (!name || !description || quantity == null) {
            return res.status(400).json({ error: 'name, description, and quantity are required' });
        }
        await invoke(username, org, 'UpdateAssetDetails', req.params.id, name, description, String(quantity));
        res.json({ message: `Asset ${req.params.id} updated` });
    } catch (err) { handleError(res, err); }
};

exports.deleteAsset = async (req, res) => {
    try {
        const { username, org } = req.user;
        await invoke(username, org, 'DeleteAsset', req.params.id);
        res.json({ message: `Asset ${req.params.id} deleted` });
    } catch (err) { handleError(res, err); }
};

// ── Supply Chain Lifecycle ────────────────────────────────────────────────────

exports.dispatchAsset = async (req, res) => {
    try {
        const { username, org } = req.user;
        await invoke(username, org, 'DispatchAsset', req.params.id);
        res.json({ message: `Asset ${req.params.id} dispatched` });
    } catch (err) { handleError(res, err); }
};

exports.markInTransit = async (req, res) => {
    try {
        const { username, org } = req.user;
        await invoke(username, org, 'MarkInTransit', req.params.id);
        res.json({ message: `Asset ${req.params.id} marked as IN_TRANSIT` });
    } catch (err) { handleError(res, err); }
};

exports.markDelivered = async (req, res) => {
    try {
        const { username, org } = req.user;
        await invoke(username, org, 'MarkDelivered', req.params.id);
        res.json({ message: `Asset ${req.params.id} marked as DELIVERED` });
    } catch (err) { handleError(res, err); }
};

exports.rejectAsset = async (req, res) => {
    try {
        const { username, org } = req.user;
        await invoke(username, org, 'RejectAsset', req.params.id);
        res.json({ message: `Asset ${req.params.id} rejected` });
    } catch (err) { handleError(res, err); }
};

exports.returnAsset = async (req, res) => {
    try {
        const { username, org } = req.user;
        await invoke(username, org, 'ReturnAsset', req.params.id);
        res.json({ message: `Asset ${req.params.id} returned` });
    } catch (err) { handleError(res, err); }
};

// ── Queries ───────────────────────────────────────────────────────────────────

exports.getAllAssets = async (req, res) => {
    try {
        const { username, org } = req.user;
        const assets = await query(username, org, 'GetAllAssets');
        res.json(assets || []);
    } catch (err) { handleError(res, err); }
};

exports.getAssetHistory = async (req, res) => {
    try {
        const { username, org } = req.user;
        const history = await query(username, org, 'GetAssetHistory', req.params.id);
        res.json(history || []);
    } catch (err) { handleError(res, err); }
};

exports.queryByOwner = async (req, res) => {
    try {
        const { username, org } = req.user;
        const assets = await query(username, org, 'QueryAssetsByOwner', req.params.ownerOrg);
        res.json(assets || []);
    } catch (err) { handleError(res, err); }
};

exports.queryByStatus = async (req, res) => {
    try {
        const { username, org } = req.user;
        const assets = await query(username, org, 'QueryAssetsByStatus', req.params.status);
        res.json(assets || []);
    } catch (err) { handleError(res, err); }
};

'use strict';

const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/assetController');
const { authenticateToken } = require('../middleware/authMiddleware');

/**
 * @swagger
 * tags:
 *   - name: Identity
 *     description: Fabric CA enrollment and user registration
 *   - name: Assets
 *     description: Core asset CRUD operations
 *   - name: Lifecycle
 *     description: Supply chain status transitions
 *   - name: Queries
 *     description: Read-only queries and audit operations
 */

// ── Identity Management ────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/asset/identity/enroll-admin:
 *   post:
 *     tags: [Identity]
 *     summary: Enroll the CA admin for an organization
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               org: { type: string, example: "manufacturer" }
 *     responses:
 *       200: { description: Admin enrolled successfully }
 */
router.post('/identity/enroll-admin', ctrl.enrollAdminHandler);

/**
 * @swagger
 * /api/asset/identity/register:
 *   post:
 *     tags: [Identity]
 *     summary: Register and enroll a new user for an organization
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username: { type: string, example: "alice" }
 *               org: { type: string, example: "manufacturer" }
 *     responses:
 *       201: { description: User registered successfully }
 */
router.post('/identity/register', ctrl.registerUserHandler);

// ── Authentication Middleware ─────────────────────────────────────────────────
// All routes below this line require a valid JWT token
router.use(authenticateToken);

// ── Asset CRUD ────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/asset/assets:
 *   post:
 *     tags: [Assets]
 *     summary: Create a new asset (ManufacturerMSP only)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               id: { type: string }
 *               name: { type: string }
 *               description: { type: string }
 *               quantity: { type: integer }
 */
router.post('/assets', ctrl.createAsset);

/**
 * @swagger
 * /api/asset/assets:
 *   get:
 *     tags: [Queries]
 *     summary: Get all assets on the ledger
 */
router.get('/assets', ctrl.getAllAssets);

/**
 * @swagger
 * /api/asset/assets/owner/{ownerOrg}:
 *   get:
 *     tags: [Queries]
 *     summary: Query assets filtered by owner organization
 *     parameters:
 *       - in: path
 *         name: ownerOrg
 *         required: true
 *         schema: { type: string }
 */
router.get('/assets/owner/:ownerOrg', ctrl.queryByOwner);

/**
 * @swagger
 * /api/asset/assets/status/{status}:
 *   get:
 *     tags: [Queries]
 *     summary: Query assets filtered by status (CREATED, DISPATCHED, IN_TRANSIT, DELIVERED, REJECTED, RETURNED)
 */
router.get('/assets/status/:status', ctrl.queryByStatus);

/**
 * @swagger
 * /api/asset/assets/{id}:
 *   get:
 *     tags: [Assets]
 *     summary: Read a single asset by ID
 */
router.get('/assets/:id', ctrl.readAsset);

/**
 * @swagger
 * /api/asset/assets/{id}:
 *   put:
 *     tags: [Assets]
 *     summary: Update asset details (current owner only, blocked after DELIVERED)
 */
router.put('/assets/:id', ctrl.updateAsset);

/**
 * @swagger
 * /api/asset/assets/{id}:
 *   delete:
 *     tags: [Assets]
 *     summary: Delete an asset (ManufacturerMSP only)
 */
router.delete('/assets/:id', ctrl.deleteAsset);

/**
 * @swagger
 * /api/asset/assets/{id}/history:
 *   get:
 *     tags: [Queries]
 *     summary: Get full transaction history for an asset
 */
router.get('/assets/:id/history', ctrl.getAssetHistory);

// ── Supply Chain Lifecycle ────────────────────────────────────────────────────

/**
 * @swagger
 * /api/asset/assets/{id}/dispatch:
 *   post:
 *     tags: [Lifecycle]
 *     summary: Dispatch asset (ManufacturerMSP only) — CREATED → DISPATCHED
 */
router.post('/assets/:id/dispatch', ctrl.dispatchAsset);

/**
 * @swagger
 * /api/asset/assets/{id}/in-transit:
 *   post:
 *     tags: [Lifecycle]
 *     summary: Mark asset in transit (DistributorMSP only) — DISPATCHED → IN_TRANSIT
 */
router.post('/assets/:id/in-transit', ctrl.markInTransit);

/**
 * @swagger
 * /api/asset/assets/{id}/deliver:
 *   post:
 *     tags: [Lifecycle]
 *     summary: Mark asset delivered (ClientMSP only) — IN_TRANSIT → DELIVERED
 */
router.post('/assets/:id/deliver', ctrl.markDelivered);

/**
 * @swagger
 * /api/asset/assets/{id}/reject:
 *   post:
 *     tags: [Lifecycle]
 *     summary: Reject asset (ClientMSP only) — IN_TRANSIT/DISPATCHED → REJECTED
 */
router.post('/assets/:id/reject', ctrl.rejectAsset);

/**
 * @swagger
 * /api/asset/assets/{id}/return:
 *   post:
 *     tags: [Lifecycle]
 *     summary: Return asset (ClientMSP only) — REJECTED → RETURNED
 */
router.post('/assets/:id/return', ctrl.returnAsset);

module.exports = router;

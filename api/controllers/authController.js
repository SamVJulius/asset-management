'use strict';

const jwt = require('jsonwebtoken');
const { Wallets } = require('fabric-network');
const path = require('path');
const fs = require('fs');

exports.login = async (req, res) => {
    try {
        const { username, org } = req.body;

        if (!username || !org) {
            return res.status(400).json({ error: 'Username and Org are required' });
        }

        // Check if user exists in the wallet
        const walletPath = path.join(process.cwd(), 'wallet');

        // Ensure wallet exists
        if (!fs.existsSync(walletPath)) {
            return res.status(404).json({ error: 'Wallet not found. No users registered.' });
        }

        const wallet = await Wallets.newFileSystemWallet(walletPath);
        const identity = await wallet.get(username);

        if (!identity) {
            return res.status(401).json({ error: `User ${username} not found in wallet. Please register first.` });
        }

        // Verify organization match (strict check based on MSP ID in identity)
        const expectedMspId = `${org.charAt(0).toUpperCase()}${org.slice(1).toLowerCase()}MSP`;
        if (identity.mspId !== expectedMspId) {
            console.warn(`Auth failure: Identity MSP ${identity.mspId} does not match expected org MSP ${expectedMspId}`);
            return res.status(401).json({ error: 'Invalid login: Organization mismatch' });
        }

        // Generate JWT
        const token = jwt.sign(
            { username, org },
            process.env.JWT_SECRET,
            { expiresIn: '12h' }
        );

        res.json({
            message: 'Login successful',
            token,
            user: { username, org }
        });

    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Internal server error during login' });
    }
};

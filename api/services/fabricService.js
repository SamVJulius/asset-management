'use strict';

const { Gateway, Wallets } = require('fabric-network');
const path = require('path');
const fs = require('fs');

const CHANNEL_NAME = process.env.CHANNEL_NAME || 'assetchannel';
const CHAINCODE_NAME = process.env.CHAINCODE_NAME || 'asset';

const ORG_MSP_MAP = {
    manufacturer: 'ManufacturerMSP',
    distributor: 'DistributorMSP',
    client: 'ClientMSP',
    auditor: 'AuditorMSP',
};

/**
 * getContract — connects to the Fabric network using the given user's wallet identity.
 * @param {string} username - wallet identity label
 * @param {string} org - organization key (manufacturer | distributor | client | auditor)
 */
async function getContract(username, org) {
    const ccpPath = path.resolve(__dirname, '..', `connection-${org}.json`);
    if (!fs.existsSync(ccpPath)) {
        throw new Error(`Connection profile not found for org: ${org}`);
    }
    const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

    const walletPath = path.join(process.cwd(), 'wallet');
    const wallet = await Wallets.newFileSystemWallet(walletPath);

    const identity = await wallet.get(username);
    if (!identity) {
        throw new Error(`Identity for user "${username}" not found in wallet. Enroll the user first.`);
    }

    // Validate the identity belongs to the expected org
    const expectedMSP = ORG_MSP_MAP[org];
    if (expectedMSP && identity.mspId !== expectedMSP) {
        throw new Error(`Identity "${username}" belongs to ${identity.mspId}, not ${expectedMSP}`);
    }

    const gateway = new Gateway();
    await gateway.connect(ccp, {
        wallet,
        identity: username,
        discovery: { enabled: true, asLocalhost: true },
    });

    const network = await gateway.getNetwork(CHANNEL_NAME);
    const contract = network.getContract(CHAINCODE_NAME);

    return { gateway, contract };
}

/**
 * query — evaluates a read-only transaction (does NOT write to ledger).
 */
async function query(username, org, fcn, ...args) {
    const { gateway, contract } = await getContract(username, org);
    try {
        const result = await contract.evaluateTransaction(fcn, ...args);
        const str = result.toString();
        if (!str) return null;
        try { return JSON.parse(str); } catch { return str; }
    } finally {
        gateway.disconnect();
    }
}

/**
 * invoke — submits a transaction (writes to ledger, requires endorsement).
 */
async function invoke(username, org, fcn, ...args) {
    const { gateway, contract } = await getContract(username, org);
    try {
        const result = await contract.submitTransaction(fcn, ...args);
        const str = result.toString();
        if (!str) return { success: true };
        try { return JSON.parse(str); } catch { return str; }
    } finally {
        gateway.disconnect();
    }
}

module.exports = { query, invoke };

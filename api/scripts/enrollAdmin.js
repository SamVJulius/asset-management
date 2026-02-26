'use strict';

/**
 * enrollAdmin.js
 * Enrolls the org's CA admin and stores the identity in the shared wallet.
 *
 * Usage:
 *   node scripts/enrollAdmin.js manufacturer
 *   node scripts/enrollAdmin.js distributor
 *   node scripts/enrollAdmin.js client
 *   node scripts/enrollAdmin.js auditor
 */

const FabricCAServices = require('fabric-ca-client');
const { Wallets } = require('fabric-network');
const path = require('path');
const fs = require('fs');

const ORG_MAP = {
    manufacturer: { mspId: 'ManufacturerMSP', caName: 'ca-manufacturer', adminName: 'manufacturerAdmin' },
    distributor: { mspId: 'DistributorMSP', caName: 'ca-distributor', adminName: 'distributorAdmin' },
    client: { mspId: 'ClientMSP', caName: 'ca-client', adminName: 'clientAdmin' },
    auditor: { mspId: 'AuditorMSP', caName: 'ca-auditor', adminName: 'auditorAdmin' },
};

async function enrollAdmin(org) {
    try {
        const orgConfig = ORG_MAP[org];
        if (!orgConfig) {
            throw new Error(`Unknown org: ${org}. Valid options: ${Object.keys(ORG_MAP).join(', ')}`);
        }

        const ccpPath = path.resolve(__dirname, '..', `connection-${org}.json`);
        const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

        const caURL = ccp.certificateAuthorities[`ca.${org}.com`].url;
        const ca = new FabricCAServices(caURL);

        const walletPath = path.join(process.cwd(), 'wallet');
        const wallet = await Wallets.newFileSystemWallet(walletPath);
        console.log(`Wallet path: ${walletPath}`);

        // In development/test mode, we always overwrite to ensure the identity matches the active CA
        const existingIdentity = await wallet.get(orgConfig.adminName);
        if (existingIdentity) {
            console.log(`Admin identity "${orgConfig.adminName}" already exists in wallet. Overwriting...`);
        }

        const enrollment = await ca.enroll({ enrollmentID: 'admin', enrollmentSecret: 'adminpw' });
        const x509Identity = {
            credentials: {
                certificate: enrollment.certificate,
                privateKey: enrollment.key.toBytes(),
            },
            mspId: orgConfig.mspId,
            type: 'X.509',
        };
        await wallet.put(orgConfig.adminName, x509Identity);
        console.log(`✅ Successfully enrolled admin for ${org} as "${orgConfig.adminName}"`);

    } catch (error) {
        console.error(`❌ Failed to enroll admin for ${org}: ${error.message}`);
        process.exit(1);
    }
}

// CLI support: allow script to be called directly
if (require.main === module) {
    const org = process.argv[2];
    if (!org) {
        console.error('Usage: node scripts/enrollAdmin.js <org>');
        process.exit(1);
    }
    enrollAdmin(org);
}

module.exports = { enrollAdmin };

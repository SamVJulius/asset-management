'use strict';

/**
 * registerUser.js
 * Registers and enrolls a new user under the specified org.
 *
 * Usage (CLI):
 *   node scripts/registerUser.js <username> <org>
 *   e.g.: node scripts/registerUser.js alice manufacturer
 *
 * Usage (API import):
 *   const { registerUser } = require('./scripts/registerUser');
 *   await registerUser('alice', 'manufacturer');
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

async function registerUser(username, org) {
    try {
        if (!username || !org) throw new Error('Both username and org are required');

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

        // Check user doesn't already exist
        // Overwrite if exists to handle network resets
        const userIdentity = await wallet.get(username);
        if (userIdentity) {
            console.log(`Identity for "${username}" already exists. Overwriting...`);
        }

        // Retrieve admin context to act as registrar
        const adminIdentity = await wallet.get(orgConfig.adminName);
        if (!adminIdentity) {
            return { success: false, message: `Admin identity for ${org} not found. Run enrollAdmin.js first.` };
        }

        const provider = wallet.getProviderRegistry().getProvider(adminIdentity.type);
        const adminUser = await provider.getUserContext(adminIdentity, orgConfig.adminName);

        // Register user with CA — CA returns a one-time secret
        const secret = await ca.register({
            affiliation: '',
            enrollmentID: username,
            role: 'client',
        }, adminUser);

        // Enroll user — retrieves their certificate and private key
        const enrollment = await ca.enroll({
            enrollmentID: username,
            enrollmentSecret: secret,
        });

        const x509Identity = {
            credentials: {
                certificate: enrollment.certificate,
                privateKey: enrollment.key.toBytes(),
            },
            mspId: orgConfig.mspId,
            type: 'X.509',
        };

        await wallet.put(username, x509Identity);
        console.log(`✅ Successfully registered and enrolled user "${username}" for org "${org}"`);
        return { success: true, message: `User "${username}" enrolled for org "${org}"` };

    } catch (error) {
        console.error(`❌ Failed to register user: ${error.message}`);
        return { success: false, error: error.message };
    }
}

// CLI support
if (require.main === module) {
    const [, , username, org] = process.argv;
    if (!username || !org) {
        console.error('Usage: node scripts/registerUser.js <username> <org>');
        process.exit(1);
    }
    registerUser(username, org).then(console.log);
}

module.exports = { registerUser };

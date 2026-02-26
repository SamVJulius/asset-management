#!/usr/bin/env bash
# scripts/registerEnroll.sh
#
# Robust generation of crypto material (MSP/TLS) for all organizations and the orderer.
#
# Usage: ./scripts/registerEnroll.sh

set -e

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="${ROOT_DIR}/bin:${PATH}"
export FABRIC_CA_CLIENT_HOME="${ROOT_DIR}/organizations/fabric-ca-client"
mkdir -p "${FABRIC_CA_CLIENT_HOME}"

# Clear old crypto before starting to ensure a clean state
# Note: network.sh --clean already does most of this, but we want to be sure.

enrollCAAdmin() {
  local ORG=$1
  local CA_PORT=$2
  local CA_NAME=$3
  local DOMAIN=$4

  echo "### Enrolling CA admin for ${ORG} ###"
  local ORG_DIR="${ROOT_DIR}/organizations/peerOrganizations/${DOMAIN}"
  mkdir -p "${ORG_DIR}"
  
  local TLS_CA_CERT="${ROOT_DIR}/organizations/fabric-ca/${ORG}/tls-cert.pem"
  if [ ! -f "${TLS_CA_CERT}" ]; then
    echo "❌ ERROR: CA TLS certificate not found at ${TLS_CA_CERT}"
    echo "Check if the CA container for ${ORG} started correctly and generated the file."
    exit 1
  fi

  # Use a separate HOME for the admin enrollment to avoid pollution
  local ADMIN_HOME="${ORG_DIR}/ca-admin"
  mkdir -p "${ADMIN_HOME}"

  fabric-ca-client enroll -u https://admin:adminpw@localhost:${CA_PORT} \
    --caname "${CA_NAME}" \
    --tls.certfiles "${TLS_CA_CERT}" \
    --home "${ADMIN_HOME}"

  # Update the main Org MSP if needed (Bootstrap logic handles some of this)
  # But we need basic MSP structure for registration commands
}

registerAndEnrollIdentity() {
  local ORG=$1
  local CA_PORT=$2
  local CA_NAME=$3
  local DOMAIN=$4
  local ID_NAME=$5
  local ID_SECRET=$6
  local ID_TYPE=$7
  local TARGET_DIR=$8 # Path where MSP and TLS should go

  echo "Processing identity: ${ID_NAME} (${ID_TYPE})"
  
  local TLS_CA_CERT="${ROOT_DIR}/organizations/fabric-ca/${ORG}/tls-cert.pem"
  local ADMIN_HOME="${ROOT_DIR}/organizations/peerOrganizations/${DOMAIN}/ca-admin"

  # 1. Register (Ignore error if already registered)
  set +e
  fabric-ca-client register --caname "${CA_NAME}" \
    --id.name "${ID_NAME}" --id.secret "${ID_SECRET}" --id.type "${ID_TYPE}" \
    --tls.certfiles "${TLS_CA_CERT}" \
    --home "${ADMIN_HOME}" > /tmp/reg_out 2>&1
  res=$?
  set -e
  if [ $res -ne 0 ]; then
    if grep -q "already registered" /tmp/reg_out; then
      echo "  Identity ${ID_NAME} already registered."
    else
      cat /tmp/reg_out
      exit $res
    fi
  fi

  # 2. Enroll MSP
  rm -rf "${TARGET_DIR}/msp"
  mkdir -p "${TARGET_DIR}/msp"
  fabric-ca-client enroll -u https://${ID_NAME}:${ID_SECRET}@localhost:${CA_PORT} \
    --caname "${CA_NAME}" \
    --tls.certfiles "${TLS_CA_CERT}" \
    --mspdir "${TARGET_DIR}/msp"

  # 3. Enroll TLS
  rm -rf "${TARGET_DIR}/tls"
  mkdir -p "${TARGET_DIR}/tls"
  fabric-ca-client enroll -u https://${ID_NAME}:${ID_SECRET}@localhost:${CA_PORT} \
    --caname "${CA_NAME}" \
    --tls.certfiles "${TLS_CA_CERT}" \
    --enrollment.profile tls \
    --csr.hosts "${ID_NAME}" \
    --csr.hosts localhost \
    --mspdir "${TARGET_DIR}/tls"

  # 4. Standardize TLS file names for Fabric consumption
  cp "${TARGET_DIR}/tls/tlscacerts/"* "${TARGET_DIR}/tls/ca.crt"
  cp "${TARGET_DIR}/tls/signcerts/"* "${TARGET_DIR}/tls/server.crt"
  cp "${TARGET_DIR}/tls/keystore/"* "${TARGET_DIR}/tls/server.key"

  # 5. Populate admincerts if this is an admin identity
  if [ "${ID_TYPE}" == "admin" ]; then
    mkdir -p "${TARGET_DIR}/msp/admincerts"
    cp "${TARGET_DIR}/msp/signcerts/"* "${TARGET_DIR}/msp/admincerts/"
  fi
}

# --- Manufacturer ---
enrollCAAdmin manufacturer 7054 ca-manufacturer manufacturer.com
registerAndEnrollIdentity manufacturer 7054 ca-manufacturer manufacturer.com peer0.manufacturer.com peerpw peer "${ROOT_DIR}/organizations/peerOrganizations/manufacturer.com/peers/peer0.manufacturer.com"
registerAndEnrollIdentity manufacturer 7054 ca-manufacturer manufacturer.com orgadmin orgadminpw admin "${ROOT_DIR}/organizations/peerOrganizations/manufacturer.com/users/Admin@manufacturer.com"
registerAndEnrollIdentity manufacturer 7054 ca-manufacturer manufacturer.com user1 user1pw client "${ROOT_DIR}/organizations/peerOrganizations/manufacturer.com/users/User1@manufacturer.com"

# --- Distributor ---
enrollCAAdmin distributor 8054 ca-distributor distributor.com
registerAndEnrollIdentity distributor 8054 ca-distributor distributor.com peer0.distributor.com peerpw peer "${ROOT_DIR}/organizations/peerOrganizations/distributor.com/peers/peer0.distributor.com"
registerAndEnrollIdentity distributor 8054 ca-distributor distributor.com orgadmin orgadminpw admin "${ROOT_DIR}/organizations/peerOrganizations/distributor.com/users/Admin@distributor.com"

# --- Client ---
enrollCAAdmin client 9054 ca-client client.com
registerAndEnrollIdentity client 9054 ca-client client.com peer0.client.com peerpw peer "${ROOT_DIR}/organizations/peerOrganizations/client.com/peers/peer0.client.com"
registerAndEnrollIdentity client 9054 ca-client client.com orgadmin orgadminpw admin "${ROOT_DIR}/organizations/peerOrganizations/client.com/users/Admin@client.com"

# --- Auditor ---
enrollCAAdmin auditor 10054 ca-auditor auditor.com
registerAndEnrollIdentity auditor 10054 ca-auditor auditor.com peer0.auditor.com peerpw peer "${ROOT_DIR}/organizations/peerOrganizations/auditor.com/peers/peer0.auditor.com"
registerAndEnrollIdentity auditor 10054 ca-auditor auditor.com orgadmin orgadminpw admin "${ROOT_DIR}/organizations/peerOrganizations/auditor.com/users/Admin@auditor.com"

# --- Orderer (using Manufacturer CA) ---
echo "### Processing Orderer (using Manufacturer CA) ###"
# We reuse the Manufacturer CA Admin for registration
registerAndEnrollIdentity manufacturer 7054 ca-manufacturer manufacturer.com orderer.example.com ordererpw orderer "${ROOT_DIR}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com"

# Final specific copy for Orderer Org MSP (required by configtxgen)
mkdir -p "${ROOT_DIR}/organizations/ordererOrganizations/example.com/msp/cacerts"
cp "${ROOT_DIR}/organizations/fabric-ca/manufacturer/ca-cert.pem" "${ROOT_DIR}/organizations/ordererOrganizations/example.com/msp/cacerts/"

echo "✅ All identities registered, enrolled, and TLS certificates placed correctly."

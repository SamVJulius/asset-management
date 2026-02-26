#!/usr/bin/env bash
# scripts/bootstrap-msps.sh
#
# Syncs Fabric CA root certificates into the peerOrganizations MSP folders.
# This makes the Peers and the Channel trust identities issued by the Fabric CA.

set -e

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ORGS_DIR="$ROOT_DIR/organizations"

sync_org() {
  local ORG=$1
  local DOMAIN=$2
  
  echo "🔄 Syncing MSP for $ORG ($DOMAIN)..."
  
  CA_CERT="$ORGS_DIR/fabric-ca/$ORG/ca-cert.pem"
  
  if [ ! -f "$CA_CERT" ]; then
    echo "❌ Error: CA cert not found at $CA_CERT. Is the CA up?"
    exit 1
  fi

  # 1. Update Organization MSP (used by configtxgen)
  ORG_MSP="$ORGS_DIR/peerOrganizations/$DOMAIN/msp"
  mkdir -p "$ORG_MSP/cacerts" "$ORG_MSP/tlscacerts"
  cp "$CA_CERT" "$ORG_MSP/cacerts/ca-cert.pem"
  cp "$CA_CERT" "$ORG_MSP/tlscacerts/ca-cert.pem"
  echo "  ✅ Updated Org MSP (cacerts & tlscacerts): $ORG_MSP"

  # 2. Update Peer MSP (used by peer container)
  PEER_MSP="$ORGS_DIR/peerOrganizations/$DOMAIN/peers/peer0.$DOMAIN/msp"
  mkdir -p "$PEER_MSP/cacerts" "$PEER_MSP/tlscacerts"
  cp "$CA_CERT" "$PEER_MSP/cacerts/ca-cert.pem"
  cp "$CA_CERT" "$PEER_MSP/tlscacerts/ca-cert.pem"
  echo "  ✅ Updated Peer MSP (cacerts & tlscacerts): $PEER_MSP"

  # 3. Add Admin cert to admincerts (required if NodeOUs not used/enabled yet)
  ADMIN_CERT="$ORGS_DIR/peerOrganizations/$DOMAIN/users/Admin@$DOMAIN/msp/signcerts/cert.pem"
  if [ -f "$ADMIN_CERT" ]; then
    mkdir -p "$ORGS_DIR/peerOrganizations/$DOMAIN/msp/admincerts"
    cp "$ADMIN_CERT" "$ORGS_DIR/peerOrganizations/$DOMAIN/msp/admincerts/"
    
    mkdir -p "$ORGS_DIR/peerOrganizations/$DOMAIN/peers/peer0.$DOMAIN/msp/admincerts"
    cp "$ADMIN_CERT" "$ORGS_DIR/peerOrganizations/$DOMAIN/peers/peer0.$DOMAIN/msp/admincerts/"

    # Also standardize the User's own cacerts/tlscacerts folder for NodeOU config.yaml
    USER_MSP="$ORGS_DIR/peerOrganizations/$DOMAIN/users/Admin@$DOMAIN/msp"
    mkdir -p "$USER_MSP/cacerts" "$USER_MSP/tlscacerts"
    cp "$CA_CERT" "$USER_MSP/cacerts/ca-cert.pem"
    cp "$CA_CERT" "$USER_MSP/tlscacerts/ca-cert.pem"
    
    if [ "$ORG" == "manufacturer" ]; then
       USER1_MSP="$ORGS_DIR/peerOrganizations/$DOMAIN/users/User1@$DOMAIN/msp"
       mkdir -p "$USER1_MSP/cacerts" "$USER1_MSP/tlscacerts"
       cp "$CA_CERT" "$USER1_MSP/cacerts/ca-cert.pem"
       cp "$CA_CERT" "$USER1_MSP/tlscacerts/ca-cert.pem"
    fi
    echo "  ✅ Added Admin cert and standardized MSP folders for $ORG"
  fi
}

sync_org manufacturer manufacturer.com
sync_org distributor  distributor.com
sync_org client       client.com
sync_org auditor      auditor.com

echo "📦 Creating combined TLS CA bundle..."
MKDIR_CLIENT_HOME="${ORGS_DIR}/fabric-ca-client"
mkdir -p "${MKDIR_CLIENT_HOME}"
ALL_TLS_CA="${MKDIR_CLIENT_HOME}/all-tls-ca.pem"
cat "$ORGS_DIR/fabric-ca/manufacturer/ca-cert.pem" > "$ALL_TLS_CA"
cat "$ORGS_DIR/fabric-ca/distributor/ca-cert.pem" >> "$ALL_TLS_CA"
cat "$ORGS_DIR/fabric-ca/client/ca-cert.pem" >> "$ALL_TLS_CA"
cat "$ORGS_DIR/fabric-ca/auditor/ca-cert.pem" >> "$ALL_TLS_CA"

# Distribute this bundle to all peers and orderer
for DOMAIN in manufacturer.com distributor.com client.com auditor.com
do
  cp "$ALL_TLS_CA" "$ORGS_DIR/peerOrganizations/$DOMAIN/peers/peer0.$DOMAIN/tls/ca.crt"
done
mkdir -p "$ORGS_DIR/ordererOrganizations/example.com/orderers/orderer.example.com/tls"
cp "$ALL_TLS_CA" "$ORGS_DIR/ordererOrganizations/example.com/orderers/orderer.example.com/tls/ca.crt"

# Final Orderer Org MSP standardization
ORDERER_ORG_MSP="$ORGS_DIR/ordererOrganizations/example.com/msp"
mkdir -p "$ORDERER_ORG_MSP/cacerts" "$ORDERER_ORG_MSP/tlscacerts"
cp "$ORGS_DIR/fabric-ca/manufacturer/ca-cert.pem" "$ORDERER_ORG_MSP/cacerts/ca-cert.pem"
cp "$ORGS_DIR/fabric-ca/manufacturer/ca-cert.pem" "$ORDERER_ORG_MSP/tlscacerts/ca-cert.pem"

ORDERER_NODE_MSP="$ORGS_DIR/ordererOrganizations/example.com/orderers/orderer.example.com/msp"
mkdir -p "$ORDERER_NODE_MSP/cacerts" "$ORDERER_NODE_MSP/tlscacerts"
cp "$ORGS_DIR/fabric-ca/manufacturer/ca-cert.pem" "$ORDERER_NODE_MSP/cacerts/ca-cert.pem"
cp "$ORGS_DIR/fabric-ca/manufacturer/ca-cert.pem" "$ORDERER_NODE_MSP/tlscacerts/ca-cert.pem"

echo "✅ All MSPs bootstrapped and TLS trust bundle distributed."

#!/usr/bin/env bash
# scripts/setup-nodeou.sh
#
# Enables NodeOUs for all organizations. This is required for Fabric to 
# correctly identify identities as 'member', 'admin', 'client', or 'peer'.
# Without this, discovery often fails with 'access denied' for CA-issued users.

set -e

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ORGS_DIR="$ROOT_DIR/organizations"

create_config() {
  local DOMAIN=$1
  local MSP_PATH=$2
  
  echo "📄 Creating config.yaml for $DOMAIN at $MSP_PATH..."
  
  # Note: The 'Certificate' path is relative to the MSP folder itself.
  cat <<EOF > "$MSP_PATH/config.yaml"
NodeOUs:
  Enable: true
  ClientOUIdentifier:
    Certificate: cacerts/ca-cert.pem
    OrganizationalUnitIdentifier: client
  PeerOUIdentifier:
    Certificate: cacerts/ca-cert.pem
    OrganizationalUnitIdentifier: peer
  AdminOUIdentifier:
    Certificate: cacerts/ca-cert.pem
    OrganizationalUnitIdentifier: admin
  OrdererOUIdentifier:
    Certificate: cacerts/ca-cert.pem
    OrganizationalUnitIdentifier: orderer
EOF
}

# 1. Update Org MSPs
for DOMAIN in manufacturer.com distributor.com client.com auditor.com
do
  create_config "$DOMAIN" "$ORGS_DIR/peerOrganizations/$DOMAIN/msp"
done

# 2. Update Peer MSPs (Peers read their own local MSP folder)
for DOMAIN in manufacturer.com distributor.com client.com auditor.com
do
  create_config "peer0.$DOMAIN" "$ORGS_DIR/peerOrganizations/$DOMAIN/peers/peer0.$DOMAIN/msp"
done

# 3. Update User MSPs (CLI uses these)
for DOMAIN in manufacturer.com distributor.com client.com auditor.com
do
  create_config "Admin@$DOMAIN" "$ORGS_DIR/peerOrganizations/$DOMAIN/users/Admin@$DOMAIN/msp"
  if [ "$DOMAIN" == "manufacturer.com" ]; then
    create_config "User1@$DOMAIN" "$ORGS_DIR/peerOrganizations/$DOMAIN/users/User1@$DOMAIN/msp"
  fi
done

# 4. Update Orderer MSP
create_config "example.com" "$ORGS_DIR/ordererOrganizations/example.com/msp"
create_config "orderer.example.com" "$ORGS_DIR/ordererOrganizations/example.com/orderers/orderer.example.com/msp"

echo "✅ NodeOUs enabled for all MSPs."

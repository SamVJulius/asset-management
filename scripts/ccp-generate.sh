#!/usr/bin/env bash
# scripts/ccp-generate.sh
#
# Generates connection profile JSON files for each org under api/
# by reading the actual TLS certificates from the organizations folder.
# Must be run from the asset-network root directory after the network is up.

set -e

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
API_DIR="$ROOT_DIR/api"
ORGS_DIR="$ROOT_DIR/organizations"

echo "📄 Generating Connection Profiles (CCP)..."

# ─── Helper ────────────────────────────────────────────────────────────────────
# Reads a certificate file and base64-encodes it inline for JSON embedding.
# We use the raw pem file path approach (fabric-network accepts file paths),
# but we also need to embed the CA cert for TLS verification.
# The generated CCPs use absolute paths so the API can be run from any CWD.

generate_ccp() {
  local ORG=$1           # e.g.  manufacturer
  local DOMAIN=$2        # e.g.  manufacturer.com
  local MSP_ID=$3        # e.g.  ManufacturerMSP
  local PEER_PORT=$4     # e.g.  7051
  local CA_PORT=$5       # e.g.  7054
  local CA_NAME=$6       # e.g.  ca-manufacturer

  local PEER_TLS_CERT="$ORGS_DIR/peerOrganizations/$DOMAIN/peers/peer0.$DOMAIN/tls/ca.crt"
  local CA_TLS_CERT="$ORGS_DIR/fabric-ca/$ORG/tls-cert.pem"
  local ORDERER_TLS_CERT="$ORGS_DIR/ordererOrganizations/example.com/orderers/orderer.example.com/tls/ca.crt"
  local OUTPUT="$API_DIR/connection-$ORG.json"

  # Verify required cert files exist
  if [ ! -f "$PEER_TLS_CERT" ]; then
    echo "  ⚠️  Warning: Peer TLS cert not found for $ORG at $PEER_TLS_CERT"
  fi

  # We store absolute paths in the CCP so the API works regardless of CWD
  cat > "$OUTPUT" << EOF
{
    "name": "asset-network-$ORG",
    "version": "1.0.0",
    "client": {
        "organization": "$MSP_ID",
        "connection": {
            "timeout": {
                "peer": { "endorser": "300" }
            }
        }
    },
    "organizations": {
        "$MSP_ID": {
            "mspid": "$MSP_ID",
            "peers": ["peer0.$DOMAIN"],
            "certificateAuthorities": ["ca.$DOMAIN"]
        }
    },
    "peers": {
        "peer0.$DOMAIN": {
            "url": "grpcs://localhost:$PEER_PORT",
            "tlsCACerts": {
                "path": "$PEER_TLS_CERT"
            },
            "grpcOptions": {
                "ssl-target-name-override": "peer0.$DOMAIN",
                "hostnameOverride": "peer0.$DOMAIN"
            }
        }
    },
    "certificateAuthorities": {
        "ca.$DOMAIN": {
            "url": "https://localhost:$CA_PORT",
            "caName": "$CA_NAME",
            "tlsCACerts": {
                "path": "$CA_TLS_CERT"
            },
            "httpOptions": { "verify": false }
        }
    },
    "orderers": {
        "orderer.example.com": {
            "url": "grpcs://localhost:7050",
            "tlsCACerts": {
                "path": "$ORDERER_TLS_CERT"
            },
            "grpcOptions": {
                "ssl-target-name-override": "orderer.example.com"
            }
        }
    },
    "channels": {
        "assetchannel": {
            "orderers": ["orderer.example.com"],
            "peers": {
                "peer0.$DOMAIN": {
                    "endorsingPeer": true,
                    "chaincodeQuery": true,
                    "ledgerQuery": true,
                    "eventSource": true
                }
            }
        }
    }
}
EOF
  echo "  ✅ Written: $OUTPUT"
}

# ─── Generate one CCP per org ─────────────────────────────────────────────────
#   generate_ccp  <org>          <domain>          <mspId>           <peerPort>  <caPort>  <caName>
generate_ccp       manufacturer   manufacturer.com   ManufacturerMSP   7051        7054      ca-manufacturer
generate_ccp       distributor    distributor.com    DistributorMSP    9051        8054      ca-distributor
generate_ccp       client         client.com         ClientMSP         11051       9054      ca-client
generate_ccp       auditor        auditor.com        AuditorMSP        13051       10054     ca-auditor

echo ""
echo "✅ All connection profiles generated in: $API_DIR/"

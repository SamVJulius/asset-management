#!/usr/bin/env bash
set -e
source scripts/env.sh

# Parse flags
USE_CA=false
CLEAN=false
for arg in "$@"; do
  if [ "$arg" == "--ca" ]; then USE_CA=true; fi
  if [ "$arg" == "--clean" ]; then CLEAN=true; fi
done

COMPOSE_BASE="-f docker/docker-compose.yaml"
COMPOSE_CA="-f docker/docker-compose-ca.yaml"

cleanCA() {
  echo "🧹 Wiping CA databases and state..."
  
  # Use a temporary alpine container to remove files created by CA containers (which are root-owned)
  docker run --rm -v "$(pwd):/data" alpine sh -c '
    echo "  Starting cleanup inside container..."
    
    # Clean specific artifacts for each organization'\''s CA, preserving configuration
    for ORG in manufacturer distributor client auditor; do
      if [ -d "/data/organizations/fabric-ca/${ORG}" ]; then
        echo "    Cleaning ${ORG} CA..."
        rm -rf /data/organizations/fabric-ca/${ORG}/fabric-ca-server.db
        rm -rf /data/organizations/fabric-ca/${ORG}/msp
        rm -rf /data/organizations/fabric-ca/${ORG}/tls-cert.pem
        rm -rf /data/organizations/fabric-ca/${ORG}/ca-cert.pem
        rm -rf /data/organizations/fabric-ca/${ORG}/IssuerPublicKey
        rm -rf /data/organizations/fabric-ca/${ORG}/IssuerRevocationPublicKey
      fi
    done
    
    # Remove generated organizations crypto material
    if [ -d "/data/organizations/peerOrganizations" ]; then
      rm -rf /data/organizations/peerOrganizations
      echo "    ✅ Cleaned: organizations/peerOrganizations"
    fi
    
    if [ -d "/data/organizations/ordererOrganizations" ]; then
      rm -rf /data/organizations/ordererOrganizations
      echo "    ✅ Cleaned: organizations/ordererOrganizations"
    fi

    # Remove channel artifacts, logs, and configtx genesis/tx files
    rm -rf /data/channel-artifacts /data/log.txt /data/*.tar.gz
    rm -rf /data/configtx/*.block /data/configtx/*.tx
    echo "    ✅ Cleaned: channel-artifacts, log.txt, *.tar.gz, configtx/*.block|tx"
  '

  # Re-create critical directories as current user to prevents Docker from creating them as root
  # This fixes "Permission denied" errors in subsequent scripts (e.g. bootstrap-msps.sh)
  # Pre-create the full path for peer and orderer MSP/TLS volumes
  for ORG in manufacturer distributor client auditor; do
    mkdir -p organizations/peerOrganizations/${ORG}.com/peers/peer0.${ORG}.com/msp
    mkdir -p organizations/peerOrganizations/${ORG}.com/peers/peer0.${ORG}.com/tls
  done
  mkdir -p organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp
  mkdir -p organizations/ordererOrganizations/example.com/orderers/orderer.example.com/tls
  mkdir -p channel-artifacts

  echo "🧹 Wiping API wallet..."
  if [ -d "api/wallet" ]; then
    rm -rf api/wallet && mkdir -p api/wallet
    echo "  ✅ Cleaned: api/wallet"
  fi
}

case "$1" in
  up)
    if [ "$CLEAN" == "true" ]; then 
      echo "Cleaning up existing network and CAs..."
      docker compose $COMPOSE_BASE down --volumes --remove-orphans
      if [ "$USE_CA" == "true" ]; then
        docker compose $COMPOSE_CA down --volumes --remove-orphans
      fi
      cleanCA
    fi
    
    echo "Starting infrastructure..."
    if [ "$USE_CA" == "true" ]; then
      echo "  1. Starting CAs..."
      docker compose $COMPOSE_CA up -d --remove-orphans
      echo "Waiting for CAs to initialize and generate certificates..."
      sleep 8

      echo "  2. Enrolling identities..."
      bash scripts/registerEnroll.sh

      echo "  3. Bootstrapping MSPs..."
      bash scripts/bootstrap-msps.sh

      echo "  4. Enabling NodeOUs..."
      bash scripts/setup-nodeou.sh

      echo "  5. Generating channel artifacts..."
      bash scripts/generate-artifacts.sh
    fi
    
    echo "  6. Starting peers and orderers..."
    docker compose $COMPOSE_BASE up -d
    echo "Waiting for peers to start..."
    sleep 3
    
    echo "Regenerating connection profiles..."
    bash scripts/ccp-generate.sh
    ;;

  down)
    echo "Stopping core network..."
    docker compose $COMPOSE_BASE down --volumes
    
    if [ "$USE_CA" == "true" ]; then
      echo "Stopping Fabric CAs..."
      docker compose $COMPOSE_CA down --volumes
      if [ "$CLEAN" == "true" ]; then cleanCA; fi
    fi
    ;;

  clean-ca)
    cleanCA
    ;;

  *)
    echo "Usage: $0 {up|down|clean-ca} [--ca] [--clean]"
    echo "  --ca      Also manage Fabric CA services"
    echo "  --clean   Wipe CA databases and wallet during up/down"
    exit 1
    ;;
esac

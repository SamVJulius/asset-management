#!/usr/bin/env bash

# This script automates running setup commands inside the CLI container
# from your host machine.

case "$1" in
  channel)
    echo "Creating channel and joining peers..."
    docker exec cli ./scripts/channel.sh
    ;;

  deploy)
    echo "Deploying chaincode..."
    docker exec cli ./scripts/chaincode.sh
    ;;

  all)
    echo "Full Setup: Channel + Chaincode..."
    docker exec cli ./scripts/channel.sh
    docker exec cli ./scripts/chaincode.sh
    ;;

  init)
    ORG=${2:-manufacturer}
    echo "Initializing ledger as $ORG..."
    docker exec cli bash -c "source scripts/set-org.sh && setOrg $ORG && \
      peer chaincode invoke -o orderer.example.com:7050 --tls --cafile \$ORDERER_CA \
      -C \$CHANNEL_NAME -n \$CC_NAME \
      --peerAddresses peer0.manufacturer.com:7051 --tlsRootCertFiles \$ROOT_DIR/organizations/peerOrganizations/manufacturer.com/peers/peer0.manufacturer.com/tls/ca.crt \
      --peerAddresses peer0.distributor.com:9051 --tlsRootCertFiles \$ROOT_DIR/organizations/peerOrganizations/distributor.com/peers/peer0.distributor.com/tls/ca.crt \
      --peerAddresses peer0.client.com:11051 --tlsRootCertFiles \$ROOT_DIR/organizations/peerOrganizations/client.com/peers/peer0.client.com/tls/ca.crt \
      --peerAddresses peer0.auditor.com:13051 --tlsRootCertFiles \$ROOT_DIR/organizations/peerOrganizations/auditor.com/peers/peer0.auditor.com/tls/ca.crt \
      -c '{\"function\":\"CreateAsset\",\"Args\":[\"asset1\",\"Part X\",\"Initial high-quality part\",\"100\"]}'"
    ;;

  create)
    ORG=${2:-manufacturer}; ID=${3:-asset2}; NAME=${4:-"Part Y"}; DESC=${5:-"New part"}; QTY=${6:-50}
    echo "Creating asset $ID as $ORG..."
    docker exec cli bash -c "source scripts/set-org.sh && setOrg $ORG && \
      peer chaincode invoke -o orderer.example.com:7050 --tls --cafile \$ORDERER_CA \
      -C \$CHANNEL_NAME -n \$CC_NAME \
      --peerAddresses peer0.manufacturer.com:7051 --tlsRootCertFiles \$ROOT_DIR/organizations/peerOrganizations/manufacturer.com/peers/peer0.manufacturer.com/tls/ca.crt \
      --peerAddresses peer0.distributor.com:9051 --tlsRootCertFiles \$ROOT_DIR/organizations/peerOrganizations/distributor.com/peers/peer0.distributor.com/tls/ca.crt \
      --peerAddresses peer0.client.com:11051 --tlsRootCertFiles \$ROOT_DIR/organizations/peerOrganizations/client.com/peers/peer0.client.com/tls/ca.crt \
      --peerAddresses peer0.auditor.com:13051 --tlsRootCertFiles \$ROOT_DIR/organizations/peerOrganizations/auditor.com/peers/peer0.auditor.com/tls/ca.crt \
      -c '{\"function\":\"CreateAsset\",\"Args\":[\"$ID\",\"$NAME\",\"$DESC\",\"$QTY\"]}'"
    ;;

  query)
    ORG=${2:-manufacturer}
    echo "Querying all assets as $ORG..."
    docker exec cli bash -c "source scripts/set-org.sh && setOrg $ORG && \
      peer chaincode query -C \$CHANNEL_NAME -n \$CC_NAME -c '{\"function\":\"GetAllAssets\",\"Args\":[]}'"
    ;;

  read)
    ORG=${2:-manufacturer}; ID=${3:-asset1}
    echo "Reading asset $ID as $ORG..."
    docker exec cli bash -c "source scripts/set-org.sh && setOrg $ORG && \
      peer chaincode query -C \$CHANNEL_NAME -n \$CC_NAME -c '{\"function\":\"ReadAsset\",\"Args\":[\"$ID\"]}'"
    ;;

  *)
    echo "Usage: $0 {channel|deploy|all|init|create|query|read}"
    echo "Example: $0 create distributor asset8 red 5 'John Doe' 200"
    exit 1
    ;;
esac

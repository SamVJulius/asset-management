#!/usr/bin/env bash
set -e
source scripts/env.sh
source scripts/set-org.sh

PACKAGE=asset.tar.gz

packageCC() { 
  echo "Packaging chaincode..."
  peer lifecycle chaincode package $PACKAGE \
    --path chaincode/asset \
    --lang golang \
    --label asset_1
}

installCC() {
  for ORG in manufacturer distributor client auditor
  do
    echo "Installing chaincode for $ORG..."
    setOrg $ORG
    # Allow failure if already installed
    set +e
    peer lifecycle chaincode install $PACKAGE 2>&1 | tee /tmp/install.log
    INSTALL_CODE=$?
    set -e
    if [ $INSTALL_CODE -ne 0 ]; then
      if grep -q "already successfully installed" /tmp/install.log; then
        echo "Chaincode already installed for $ORG, skipping..."
      else
        echo "Chaincode installation failed for $ORG"
        cat /tmp/install.log
        exit 1
      fi
    fi
  done
}

approveCC() {
  # Set context to manufacturer to get the PACKAGE_ID
  setOrg manufacturer
  
  PACKAGE_ID=$(peer lifecycle chaincode queryinstalled \
    | grep asset_1 | awk -F',' '{print $1}' | awk '{print $3}')
  
  if [ -z "$PACKAGE_ID" ]; then
    echo "Error: PACKAGE_ID not found. Make sure chaincode is installed."
    exit 1
  fi

  for ORG in manufacturer distributor client auditor
  do
    echo "Approving chaincode for $ORG..."
    setOrg $ORG

    peer lifecycle chaincode approveformyorg \
      -o orderer.example.com:7050 \
      --ordererTLSHostnameOverride orderer.example.com \
      --channelID $CHANNEL_NAME \
      --name $CC_NAME \
      --version $CC_VERSION \
      --package-id $PACKAGE_ID \
      --sequence $CC_SEQUENCE \
      --tls --cafile $ORDERER_CA
  done
}

commitCC() {
  echo "Committing chaincode definition..."
  setOrg manufacturer

  peer lifecycle chaincode commit \
    -o orderer.example.com:7050 \
    --ordererTLSHostnameOverride orderer.example.com \
    --channelID $CHANNEL_NAME \
    --name $CC_NAME \
    --version $CC_VERSION \
    --sequence $CC_SEQUENCE \
    --tls --cafile $ORDERER_CA \
    --peerAddresses peer0.manufacturer.com:7051 \
    --tlsRootCertFiles $ROOT_DIR/organizations/peerOrganizations/manufacturer.com/peers/peer0.manufacturer.com/tls/ca.crt \
    --peerAddresses peer0.distributor.com:9051 \
    --tlsRootCertFiles $ROOT_DIR/organizations/peerOrganizations/distributor.com/peers/peer0.distributor.com/tls/ca.crt \
    --peerAddresses peer0.client.com:11051 \
    --tlsRootCertFiles $ROOT_DIR/organizations/peerOrganizations/client.com/peers/peer0.client.com/tls/ca.crt \
    --peerAddresses peer0.auditor.com:13051 \
    --tlsRootCertFiles $ROOT_DIR/organizations/peerOrganizations/auditor.com/peers/peer0.auditor.com/tls/ca.crt
}

packageCC
installCC
approveCC
commitCC

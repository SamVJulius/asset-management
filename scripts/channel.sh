#!/usr/bin/env bash
source scripts/env.sh
source scripts/set-org.sh

createChannel() {

  setOrg manufacturer

  peer channel create \
    -o orderer.example.com:7050 \
    --ordererTLSHostnameOverride orderer.example.com \
    -c $CHANNEL_NAME \
    -f configtx/channel.tx \
    --outputBlock ${CHANNEL_NAME}.block \
    --tls \
    --cafile $ORDERER_CA
}

joinAll() {
  for ORG in manufacturer distributor client auditor
  do
    echo "Joining $ORG to channel..."
    setOrg $ORG
    peer channel join -b ${CHANNEL_NAME}.block
  done
}

updateAnchorPeers() {
  for ORG in manufacturer distributor client auditor
  do
    echo "Updating anchor peers for $ORG..."
    setOrg $ORG
    
    # Capitalize first letter for MSP name
    ORG_MSP_ID="$(echo ${ORG:0:1} | tr '[:lower:]' '[:upper:]')${ORG:1}MSP"
    
    peer channel update \
      -o orderer.example.com:7050 \
      --ordererTLSHostnameOverride orderer.example.com \
      -c $CHANNEL_NAME \
      -f configtx/${ORG_MSP_ID}anchors.tx \
      --tls \
      --cafile $ORDERER_CA
  done
}

createChannel
joinAll
updateAnchorPeers

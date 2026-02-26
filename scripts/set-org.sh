#!/usr/bin/env bash
source "$(dirname "${BASH_SOURCE[0]}")/env.sh"

setOrg() {
  ORG=$1

  case $ORG in
    manufacturer)
      export CORE_PEER_LOCALMSPID=ManufacturerMSP
      export CORE_PEER_ADDRESS=peer0.manufacturer.com:7051
      export CORE_PEER_TLS_ROOTCERT_FILE=$ROOT_DIR/organizations/peerOrganizations/manufacturer.com/peers/peer0.manufacturer.com/tls/ca.crt
      export CORE_PEER_MSPCONFIGPATH=$ROOT_DIR/organizations/peerOrganizations/manufacturer.com/users/Admin@manufacturer.com/msp
      ;;

    distributor)
      export CORE_PEER_LOCALMSPID=DistributorMSP
      export CORE_PEER_ADDRESS=peer0.distributor.com:9051
      export CORE_PEER_TLS_ROOTCERT_FILE=$ROOT_DIR/organizations/peerOrganizations/distributor.com/peers/peer0.distributor.com/tls/ca.crt
      export CORE_PEER_MSPCONFIGPATH=$ROOT_DIR/organizations/peerOrganizations/distributor.com/users/Admin@distributor.com/msp
      ;;

    client)
      export CORE_PEER_LOCALMSPID=ClientMSP
      export CORE_PEER_ADDRESS=peer0.client.com:11051
      export CORE_PEER_TLS_ROOTCERT_FILE=$ROOT_DIR/organizations/peerOrganizations/client.com/peers/peer0.client.com/tls/ca.crt
      export CORE_PEER_MSPCONFIGPATH=$ROOT_DIR/organizations/peerOrganizations/client.com/users/Admin@client.com/msp
      ;;

    auditor)
      export CORE_PEER_LOCALMSPID=AuditorMSP
      export CORE_PEER_ADDRESS=peer0.auditor.com:13051
      export CORE_PEER_TLS_ROOTCERT_FILE=$ROOT_DIR/organizations/peerOrganizations/auditor.com/peers/peer0.auditor.com/tls/ca.crt
      export CORE_PEER_MSPCONFIGPATH=$ROOT_DIR/organizations/peerOrganizations/auditor.com/users/Admin@auditor.com/msp
      ;;
  esac

  export CORE_PEER_TLS_ENABLED=true
}

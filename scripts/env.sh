#!/usr/bin/env bash

# =====================================================
# ROOT + PATH
# =====================================================

export ROOT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)

export FABRIC_CFG_PATH=$ROOT_DIR/config
export PATH=$ROOT_DIR/bin:$PATH

# =====================================================
# GLOBAL NETWORK SETTINGS
# =====================================================

export CHANNEL_NAME=assetchannel

export CC_NAME=asset
export CC_VERSION=1.0
export CC_SEQUENCE=1

# =====================================================
# ORDERER CONFIG
# =====================================================

export ORDERER_TLS_HOSTNAME=orderer.example.com

export ORDERER_CA=$ROOT_DIR/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/tls/ca.crt

# =====================================================
# FABRIC GLOBALS (VERY IMPORTANT)
# =====================================================

export CORE_PEER_TLS_ENABLED=true

# Prevents missing core.yaml problems
export FABRIC_LOGGING_SPEC=INFO

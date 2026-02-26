#!/usr/bin/env bash
# scripts/generate-artifacts.sh
#
# Regenerates the Fabric channel artifacts (Genesis Block and Channel Transaction)
# based on the current configtx/configtx.yaml. 
# This is crucial when switching from static to CA-based identities or changing policies.

set -e

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
export FABRIC_CFG_PATH="$ROOT_DIR/configtx"
OUTPUT_DIR="$ROOT_DIR/configtx"

echo "🧹 Cleaning old artifacts..."
rm -rf "$OUTPUT_DIR/genesis.block" "$OUTPUT_DIR/channel.tx" "$OUTPUT_DIR"/*.tx

echo "🏗️  Generating Genesis Block for System Channel..."
"$ROOT_DIR/bin/configtxgen" -profile SystemChannel \
    -outputBlock "$OUTPUT_DIR/genesis.block" \
    -channelID system-channel

echo "🏗️  Generating Channel Creation Transaction for assetchannel..."
"$ROOT_DIR/bin/configtxgen" -profile AssetChannel \
    -outputCreateChannelTx "$OUTPUT_DIR/channel.tx" \
    -channelID assetchannel

echo "🏗️  Generating Anchor Peer Updates..."
for org in Manufacturer Distributor Client Auditor
do
    echo "  📍 For $org..."
    "$ROOT_DIR/bin/configtxgen" -profile AssetChannel \
        -outputAnchorPeersUpdate "$OUTPUT_DIR/${org}MSPanchors.tx" \
        -channelID assetchannel \
        -asOrg $org
done

echo "✅ Artifacts regenerated successfully in $OUTPUT_DIR/"

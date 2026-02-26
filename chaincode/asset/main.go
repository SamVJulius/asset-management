package main

import (
	"encoding/json"
	"fmt"
	"log"
	"time"

	"github.com/hyperledger/fabric-contract-api-go/v2/contractapi"
)

// ─── Constants ───────────────────────────────────────────────────────────────

const (
	StatusCreated    = "CREATED"
	StatusDispatched = "DISPATCHED"
	StatusInTransit  = "IN_TRANSIT"
	StatusDelivered  = "DELIVERED"
	StatusRejected   = "REJECTED"
	StatusReturned   = "RETURNED"

	MSPManufacturer = "ManufacturerMSP"
	MSPDistributor  = "DistributorMSP"
	MSPClient       = "ClientMSP"
	MSPAuditor      = "AuditorMSP"

	IndexOwner  = "ownerOrg~id"
	IndexStatus = "status~id"
)

// ─── Data Model ──────────────────────────────────────────────────────────────

// Asset is the production-grade asset stored on the ledger.
type Asset struct {
	ID            string    `json:"ID"`
	Name          string    `json:"Name"`
	Description   string    `json:"Description"`
	Quantity      int       `json:"Quantity"`
	OwnerOrg      string    `json:"OwnerOrg"`
	Status        string    `json:"Status"`
	CreatedBy     string    `json:"CreatedBy"`
	CreatedAt     time.Time `json:"CreatedAt"`
	LastUpdatedAt time.Time `json:"LastUpdatedAt"`
}

// HistoryRecord is a single entry from GetHistoryForKey.
type HistoryRecord struct {
	TxID      string    `json:"TxID"`
	Timestamp time.Time `json:"Timestamp"`
	IsDelete  bool      `json:"IsDelete"`
	Value     *Asset    `json:"Value"`
}

// ─── SmartContract ───────────────────────────────────────────────────────────

// SmartContract provides functions for managing supply chain assets.
type SmartContract struct {
	contractapi.Contract
}

// ─── ABAC Helpers ────────────────────────────────────────────────────────────

// getClientMSP returns the MSP ID of the transaction submitter.
func getClientMSP(ctx contractapi.TransactionContextInterface) (string, error) {
	mspID, err := ctx.GetClientIdentity().GetMSPID()
	if err != nil {
		return "", fmt.Errorf("failed to get client MSP ID: %v", err)
	}
	return mspID, nil
}

// authorizeOrg returns an error if the caller's MSP is not in the allowed list.
func authorizeOrg(ctx contractapi.TransactionContextInterface, allowed ...string) error {
	mspID, err := getClientMSP(ctx)
	if err != nil {
		return err
	}
	for _, a := range allowed {
		if mspID == a {
			return nil
		}
	}
	return fmt.Errorf("unauthorized: MSP '%s' is not permitted to perform this action", mspID)
}

// ─── Composite Key Helpers ───────────────────────────────────────────────────

func (s *SmartContract) createCompositeKeys(ctx contractapi.TransactionContextInterface, asset *Asset) error {
	// ownerOrg index
	ownerKey, err := ctx.GetStub().CreateCompositeKey(IndexOwner, []string{asset.OwnerOrg, asset.ID})
	if err != nil {
		return err
	}
	if err := ctx.GetStub().PutState(ownerKey, []byte{0x00}); err != nil {
		return err
	}
	// status index
	statusKey, err := ctx.GetStub().CreateCompositeKey(IndexStatus, []string{asset.Status, asset.ID})
	if err != nil {
		return err
	}
	return ctx.GetStub().PutState(statusKey, []byte{0x00})
}

func (s *SmartContract) deleteCompositeKeys(ctx contractapi.TransactionContextInterface, asset *Asset) error {
	ownerKey, err := ctx.GetStub().CreateCompositeKey(IndexOwner, []string{asset.OwnerOrg, asset.ID})
	if err != nil {
		return err
	}
	if err := ctx.GetStub().DelState(ownerKey); err != nil {
		return err
	}
	statusKey, err := ctx.GetStub().CreateCompositeKey(IndexStatus, []string{asset.Status, asset.ID})
	if err != nil {
		return err
	}
	return ctx.GetStub().DelState(statusKey)
}

// ─── Internal Save ───────────────────────────────────────────────────────────

func (s *SmartContract) saveAsset(ctx contractapi.TransactionContextInterface, asset *Asset) error {
	assetJSON, err := json.Marshal(asset)
	if err != nil {
		return err
	}
	return ctx.GetStub().PutState(asset.ID, assetJSON)
}

func (s *SmartContract) getAsset(ctx contractapi.TransactionContextInterface, id string) (*Asset, error) {
	assetJSON, err := ctx.GetStub().GetState(id)
	if err != nil {
		return nil, fmt.Errorf("failed to read asset %s: %v", id, err)
	}
	if assetJSON == nil {
		return nil, fmt.Errorf("asset %s does not exist", id)
	}
	var asset Asset
	if err := json.Unmarshal(assetJSON, &asset); err != nil {
		return nil, err
	}
	return &asset, nil
}

// ─── Core Asset Operations ───────────────────────────────────────────────────

// CreateAsset creates a new asset on the ledger.
// Restricted to: ManufacturerMSP.
func (s *SmartContract) CreateAsset(ctx contractapi.TransactionContextInterface, id, name, description string, quantity int) error {
	if err := authorizeOrg(ctx, MSPManufacturer); err != nil {
		return err
	}
	if quantity <= 0 {
		return fmt.Errorf("quantity must be greater than 0")
	}

	exists, err := s.AssetExists(ctx, id)
	if err != nil {
		return err
	}
	if exists {
		return fmt.Errorf("asset %s already exists", id)
	}

	mspID, _ := getClientMSP(ctx)
	txTimestamp, err := ctx.GetStub().GetTxTimestamp()
	if err != nil {
		return fmt.Errorf("failed to get transaction timestamp: %v", err)
	}
	now := time.Unix(txTimestamp.Seconds, int64(txTimestamp.Nanos)).UTC()

	asset := &Asset{
		ID:            id,
		Name:          name,
		Description:   description,
		Quantity:      quantity,
		OwnerOrg:      mspID,
		Status:        StatusCreated,
		CreatedBy:     mspID,
		CreatedAt:     now,
		LastUpdatedAt: now,
	}

	if err := s.saveAsset(ctx, asset); err != nil {
		return err
	}
	if err := s.createCompositeKeys(ctx, asset); err != nil {
		return err
	}

	eventPayload, _ := json.Marshal(asset)
	ctx.GetStub().SetEvent("AssetCreated", eventPayload)
	return nil
}

// ReadAsset returns the asset with the given ID.
// Accessible to all organizations.
func (s *SmartContract) ReadAsset(ctx contractapi.TransactionContextInterface, id string) (*Asset, error) {
	return s.getAsset(ctx, id)
}

// UpdateAssetDetails updates the name, description, or quantity of an asset.
// Restricted to: current OwnerOrg. Blocked after DELIVERED status.
func (s *SmartContract) UpdateAssetDetails(ctx contractapi.TransactionContextInterface, id, name, description string, quantity int) error {
	mspID, err := getClientMSP(ctx)
	if err != nil {
		return err
	}

	asset, err := s.getAsset(ctx, id)
	if err != nil {
		return err
	}
	if asset.OwnerOrg != mspID {
		return fmt.Errorf("unauthorized: only the current owner (%s) can update asset details", asset.OwnerOrg)
	}
	if asset.Status == StatusDelivered {
		return fmt.Errorf("asset %s has been delivered and cannot be modified", id)
	}
	if quantity <= 0 {
		return fmt.Errorf("quantity must be greater than 0")
	}

	asset.Name = name
	asset.Description = description
	asset.Quantity = quantity

	txTimestamp, err := ctx.GetStub().GetTxTimestamp()
	if err != nil {
		return fmt.Errorf("failed to get transaction timestamp: %v", err)
	}
	asset.LastUpdatedAt = time.Unix(txTimestamp.Seconds, int64(txTimestamp.Nanos)).UTC()

	return s.saveAsset(ctx, asset)
}

// DeleteAsset removes an asset from the ledger.
// Restricted to: ManufacturerMSP.
func (s *SmartContract) DeleteAsset(ctx contractapi.TransactionContextInterface, id string) error {
	if err := authorizeOrg(ctx, MSPManufacturer); err != nil {
		return err
	}

	asset, err := s.getAsset(ctx, id)
	if err != nil {
		return err
	}

	if err := s.deleteCompositeKeys(ctx, asset); err != nil {
		return err
	}
	return ctx.GetStub().DelState(id)
}

// transferAsset changes the OwnerOrg of an asset and updates composite keys.
// This is a private helper and should be called within lifecycle functions.
func (s *SmartContract) transferAsset(ctx contractapi.TransactionContextInterface, asset *Asset, newOwnerOrg string) error {
	// Note: We proceed even if owner is same, as status or other fields might have changed
	// and we need to update timestamp and save the state.
	
	// Update composite keys (both status and owner may have changed in the caller)
	if err := s.deleteCompositeKeys(ctx, asset); err != nil {
		return err
	}

	prevOwner := asset.OwnerOrg
	asset.OwnerOrg = newOwnerOrg

	txTimestamp, err := ctx.GetStub().GetTxTimestamp()
	if err != nil {
		return fmt.Errorf("failed to get transaction timestamp: %v", err)
	}
	asset.LastUpdatedAt = time.Unix(txTimestamp.Seconds, int64(txTimestamp.Nanos)).UTC()

	if err := s.saveAsset(ctx, asset); err != nil {
		return err
	}
	if err := s.createCompositeKeys(ctx, asset); err != nil {
		return err
	}

	eventPayload, _ := json.Marshal(map[string]string{
		"ID":         asset.ID,
		"PrevOwner":  prevOwner,
		"NewOwner":   newOwnerOrg,
	})
	ctx.GetStub().SetEvent("AssetTransferred", eventPayload)
	return nil
}

// ─── Supply Chain Lifecycle ───────────────────────────────────────────────────

// DispatchAsset transitions the asset from CREATED to DISPATCHED.
// Restricted to: ManufacturerMSP.
func (s *SmartContract) DispatchAsset(ctx contractapi.TransactionContextInterface, id string) error {
	if err := authorizeOrg(ctx, MSPManufacturer); err != nil {
		return err
	}
	return s.transitionStatus(ctx, id, StatusCreated, StatusDispatched)
}

// MarkInTransit transitions the asset from DISPATCHED to IN_TRANSIT and transfers ownership to the Distributor.
// Restricted to: DistributorMSP.
func (s *SmartContract) MarkInTransit(ctx contractapi.TransactionContextInterface, id string) error {
	if err := authorizeOrg(ctx, MSPDistributor); err != nil {
		return err
	}
	asset, err := s.getAsset(ctx, id)
	if err != nil {
		return err
	}
	if asset.Status != StatusDispatched {
		return fmt.Errorf("invalid transition: asset must be DISPATCHED, current: %s", asset.Status)
	}

	asset.Status = StatusInTransit
	return s.transferAsset(ctx, asset, MSPDistributor)
}

// MarkDelivered transitions the asset from IN_TRANSIT to DELIVERED and transfers ownership to the Client.
// Restricted to: ClientMSP.
func (s *SmartContract) MarkDelivered(ctx contractapi.TransactionContextInterface, id string) error {
	if err := authorizeOrg(ctx, MSPClient); err != nil {
		return err
	}
	asset, err := s.getAsset(ctx, id)
	if err != nil {
		return err
	}
	if asset.Status != StatusInTransit {
		return fmt.Errorf("invalid transition: asset must be IN_TRANSIT to be delivered, current status: %s", asset.Status)
	}

	asset.Status = StatusDelivered
	if err := s.transferAsset(ctx, asset, MSPClient); err != nil {
		return err
	}

	// Override transfer event with delivery event
	eventPayload, _ := json.Marshal(asset)
	ctx.GetStub().SetEvent("AssetDelivered", eventPayload)
	return nil
}

// RejectAsset transitions the asset from IN_TRANSIT/DISPATCHED to REJECTED.
// Restricted to: ClientMSP.
func (s *SmartContract) RejectAsset(ctx contractapi.TransactionContextInterface, id string) error {
	if err := authorizeOrg(ctx, MSPClient); err != nil {
		return err
	}
	asset, err := s.getAsset(ctx, id)
	if err != nil {
		return err
	}
	if asset.Status != StatusInTransit && asset.Status != StatusDispatched {
		return fmt.Errorf("cannot reject asset in status: %s", asset.Status)
	}
	if err := s.deleteCompositeKeys(ctx, asset); err != nil {
		return err
	}
	asset.Status = StatusRejected

	txTimestamp, err := ctx.GetStub().GetTxTimestamp()
	if err != nil {
		return fmt.Errorf("failed to get transaction timestamp: %v", err)
	}
	asset.LastUpdatedAt = time.Unix(txTimestamp.Seconds, int64(txTimestamp.Nanos)).UTC()
	if err := s.saveAsset(ctx, asset); err != nil {
		return err
	}
	if err := s.createCompositeKeys(ctx, asset); err != nil {
		return err
	}
	eventPayload, _ := json.Marshal(asset)
	ctx.GetStub().SetEvent("AssetRejected", eventPayload)
	return nil
}

// ReturnAsset transitions the asset from REJECTED to RETURNED and transfers ownership back to the Manufacturer.
// Restricted to: ClientMSP.
func (s *SmartContract) ReturnAsset(ctx contractapi.TransactionContextInterface, id string) error {
	if err := authorizeOrg(ctx, MSPClient); err != nil {
		return err
	}
	asset, err := s.getAsset(ctx, id)
	if err != nil {
		return err
	}
	if asset.Status != StatusRejected {
		return fmt.Errorf("invalid transition: asset must be REJECTED, current: %s", asset.Status)
	}

	asset.Status = StatusReturned
	return s.transferAsset(ctx, asset, MSPManufacturer)
}

// transitionStatus is a generic status transition helper.
func (s *SmartContract) transitionStatus(ctx contractapi.TransactionContextInterface, id, fromStatus, toStatus string) error {
	asset, err := s.getAsset(ctx, id)
	if err != nil {
		return err
	}
	if asset.Status != fromStatus {
		return fmt.Errorf("invalid transition: asset must be in %s status, current: %s", fromStatus, asset.Status)
	}
	if err := s.deleteCompositeKeys(ctx, asset); err != nil {
		return err
	}
	asset.Status = toStatus

	txTimestamp, err := ctx.GetStub().GetTxTimestamp()
	if err != nil {
		return fmt.Errorf("failed to get transaction timestamp: %v", err)
	}
	asset.LastUpdatedAt = time.Unix(txTimestamp.Seconds, int64(txTimestamp.Nanos)).UTC()
	if err := s.saveAsset(ctx, asset); err != nil {
		return err
	}
	return s.createCompositeKeys(ctx, asset)
}

// ─── Query & History ──────────────────────────────────────────────────────────

// GetAllAssets returns all assets in the world state.
// Accessible to all organizations including AuditorMSP.
func (s *SmartContract) GetAllAssets(ctx contractapi.TransactionContextInterface) ([]*Asset, error) {
	resultsIterator, err := ctx.GetStub().GetStateByRange("", "")
	if err != nil {
		return nil, err
	}
	defer resultsIterator.Close()

	var assets []*Asset
	for resultsIterator.HasNext() {
		queryResponse, err := resultsIterator.Next()
		if err != nil {
			return nil, err
		}
		// Skip composite keys (they start with \x00)
		if len(queryResponse.Key) > 0 && queryResponse.Key[0] == 0x00 {
			continue
		}
		var asset Asset
		if err := json.Unmarshal(queryResponse.Value, &asset); err != nil {
			continue
		}
		assets = append(assets, &asset)
	}
	return assets, nil
}

// AssetExists returns true if the asset with given ID exists in world state.
func (s *SmartContract) AssetExists(ctx contractapi.TransactionContextInterface, id string) (bool, error) {
	assetJSON, err := ctx.GetStub().GetState(id)
	if err != nil {
		return false, err
	}
	return assetJSON != nil, nil
}

// GetAssetHistory returns the full transaction history for a given asset ID.
// Accessible to all organizations.
func (s *SmartContract) GetAssetHistory(ctx contractapi.TransactionContextInterface, id string) ([]*HistoryRecord, error) {
	historyIterator, err := ctx.GetStub().GetHistoryForKey(id)
	if err != nil {
		return nil, fmt.Errorf("failed to get history for asset %s: %v", id, err)
	}
	defer historyIterator.Close()

	var records []*HistoryRecord
	for historyIterator.HasNext() {
		response, err := historyIterator.Next()
		if err != nil {
			return nil, err
		}

		record := &HistoryRecord{
			TxID:      response.TxId,
			Timestamp: time.Unix(response.Timestamp.Seconds, int64(response.Timestamp.Nanos)).UTC(),
			IsDelete:  response.IsDelete,
		}

		if !response.IsDelete {
			var asset Asset
			if err := json.Unmarshal(response.Value, &asset); err == nil {
				record.Value = &asset
			}
		}
		records = append(records, record)
	}
	return records, nil
}

// QueryAssetsByOwner returns all assets owned by a specific organization.
// Uses composite key index for efficient LevelDB lookup.
func (s *SmartContract) QueryAssetsByOwner(ctx contractapi.TransactionContextInterface, ownerOrg string) ([]*Asset, error) {
	iterator, err := ctx.GetStub().GetStateByPartialCompositeKey(IndexOwner, []string{ownerOrg})
	if err != nil {
		return nil, err
	}
	defer iterator.Close()

	var assets []*Asset
	for iterator.HasNext() {
		resp, err := iterator.Next()
		if err != nil {
			return nil, err
		}
		_, parts, err := ctx.GetStub().SplitCompositeKey(resp.Key)
		if err != nil || len(parts) < 2 {
			continue
		}
		id := parts[1]
		asset, err := s.getAsset(ctx, id)
		if err != nil {
			continue
		}
		assets = append(assets, asset)
	}
	return assets, nil
}

// QueryAssetsByStatus returns all assets with the given status (e.g. "CREATED", "DISPATCHED").
// Uses composite key index for efficient LevelDB lookup.
func (s *SmartContract) QueryAssetsByStatus(ctx contractapi.TransactionContextInterface, status string) ([]*Asset, error) {
	iterator, err := ctx.GetStub().GetStateByPartialCompositeKey(IndexStatus, []string{status})
	if err != nil {
		return nil, err
	}
	defer iterator.Close()

	var assets []*Asset
	for iterator.HasNext() {
		resp, err := iterator.Next()
		if err != nil {
			return nil, err
		}
		_, parts, err := ctx.GetStub().SplitCompositeKey(resp.Key)
		if err != nil || len(parts) < 2 {
			continue
		}
		id := parts[1]
		asset, err := s.getAsset(ctx, id)
		if err != nil {
			continue
		}
		assets = append(assets, asset)
	}
	return assets, nil
}

// ─── Main ─────────────────────────────────────────────────────────────────────

func main() {
	assetChaincode, err := contractapi.NewChaincode(&SmartContract{})
	if err != nil {
		log.Panicf("Error creating asset chaincode: %v", err)
	}
	if err := assetChaincode.Start(); err != nil {
		log.Panicf("Error starting asset chaincode: %v", err)
	}
}
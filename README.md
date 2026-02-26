# Asset Supply Chain Network

This repository contains a full-stack decentralized application built on Hyperledger Fabric. It provides a complete supply chain traceability solution allowing participants to track assets from creation to delivery.

## 🏗️ Architecture Overview

The application follows a standard 3-tier architecture, integrating a modern web frontend, a middleware API gateway, and a permissioned blockchain ledger.

```mermaid
graph TD
    %% Define Styles
    classDef frontend fill:#61dafb,stroke:#000,stroke-width:2px,color:#000
    classDef api fill:#68a063,stroke:#000,stroke-width:2px,color:#fff
    classDef hlf fill:#2f3136,stroke:#000,stroke-width:2px,color:#fff
    classDef cc fill:#00ADD8,stroke:#000,stroke-width:2px,color:#000

    subgraph "Presentation Layer"
        UI["React + Vite Frontend<br/>Role-Based Dashboards"]:::frontend
    end

    subgraph "Middleware Layer"
        API["Node.js Express API<br/>REST & Swagger"]:::api
        SDK["Fabric Gateway / SDK"]:::api
        API --> SDK
    end

    subgraph "Blockchain Layer (Hyperledger Fabric)"
        CC["Asset Chaincode (Go)"]:::cc
        Ledger[("World State<br/>LevelDB")]:::hlf
        
        Org1(("Manufacturer<br/>Peer")):::hlf
        Org2(("Distributor<br/>Peer")):::hlf
        Org3(("Client<br/>Peer")):::hlf
        Org4(("Auditor<br/>Peer")):::hlf

        CC --> Ledger
        Org1 -.-> CC
        Org2 -.-> CC
        Org3 -.-> CC
        Org4 -.-> CC
    end

    UI -- "HTTP/REST<br/>JSON" --> API
    SDK -- "gRPC" --> Org1
    SDK -- "gRPC" --> Org2
    SDK -- "gRPC" --> Org3
    SDK -- "gRPC" --> Org4
```

### Components

1. **Frontend (`/frontend`)**
   - Built with **React 19** and **Vite**.
   - Handles role-based authentication and displays specific dashboards depending on the user's organization.
   - Uses `axios` for API communication and `recharts` for visual analytics.

2. **Backend API (`/api`)**
   - An **Express.js** application acting as the API Gateway.
   - Exposes RESTful endpoints (`/api/auth`, `/api/asset`) for the frontend to interact with the ledger.
   - Manages wallet identities and connects to the Fabric network using the Fabric SDK.
   - Includes auto-generated **Swagger documentation** available at `/api/asset/api-docs`.

3. **Smart Contract / Chaincode (`/chaincode`)**
   - Written in **Go** using the `fabric-contract-api-go`.
   - Implements strict **Attribute-Based Access Control (ABAC)** and restricts functions based on the caller's MSP ID.
   - Defines the core asset entity and maintains composite keys for performant state queries by owner or by status.

4. **Network Configuration (`/scripts`, `/config`, `/docker`)**
   - Shell scripts orchestrate the creation of crypto materials, deployment of channels, and orchestration of Docker containers for peers, orderers, and Certificate Authorities.

---

## 🔗 Supply Chain Lifecycle

Assets go through a strict lifecycle enforced by the chaincode.

```mermaid
stateDiagram-v2
    [*] --> CREATED : Manufacturer (CreateAsset)
    CREATED --> DISPATCHED : Manufacturer (DispatchAsset)
    DISPATCHED --> IN_TRANSIT : Distributor (MarkInTransit)
    
    IN_TRANSIT --> DELIVERED : Client (MarkDelivered)
    IN_TRANSIT --> REJECTED : Client (RejectAsset)
    DISPATCHED --> REJECTED : Client (RejectAsset)
    
    REJECTED --> RETURNED : Client (ReturnAsset)
    
    DELIVERED --> [*]
    RETURNED --> [*]
```

### Participant Roles

- **Manufacturer (`ManufacturerMSP`)**: Creates the asset on the ledger and dispatches it. Owns the asset initially.
- **Distributor (`DistributorMSP`)**: Takes ownership of the asset during transit. Responsible for marking the asset as `IN_TRANSIT`.
- **Client (`ClientMSP`)**: The final receiver. Can either accept (`DELIVERED`) or reject (`REJECTED`) the asset. Once delivered, ownership transfers to the client. If rejected, it can transition to `RETURNED`.
- **Auditor (`AuditorMSP`)**: Has read-only access to query all assets and track history/provenance across the supply chain, ensuring compliance.

---

## 🚀 Setup and Installation

### 1. Start the Fabric Network
Navigate to the root directory where the scripts are located and bring up the network:
```bash
cd scripts
./network.sh up createChannel -ca -c assetchannel
./chaincode.sh deploy asset
```

### 2. Start the Backend API
Install dependencies and run the Node.js API server:
```bash
cd api
npm install
npm start
```
The API will run on `http://localhost:4000`. You can test the endpoints using the Swagger UI at `http://localhost:4000/api/asset/api-docs`.

### 3. Start the Frontend Application
In a separate terminal, install the dependencies and start the Vite development server:
```bash
cd frontend
npm install
npm run dev
```
The application will be accessible at `http://localhost:5173`. Make sure to register/login with the appropriate roles to interact with the chaincode.

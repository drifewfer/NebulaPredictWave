# Nebula Predict Wave

> **FHE-Powered Privacy-Preserving Prediction Market on Ethereum**

A fully decentralized, user-driven multi-checkpoint trend prediction game built with Zama's Fully Homomorphic Encryption (FHE) technology. Players submit encrypted predictions that remain completely private until the wave concludes, ensuring fair gameplay without information asymmetry.

---

## Demo Video

https://github.com/user-attachments/assets/vedio.mp4

---

## Live Demo

**Production URL**: [https://npw-fhe.vercel.app](https://npw-fhe.vercel.app)

**Deployed Contract**: Ethereum Sepolia Testnet

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [How It Works](#how-it-works)
- [Game Mechanics](#game-mechanics)
- [Technical Architecture](#technical-architecture)
- [FHE Implementation Details](#fhe-implementation-details)
- [Smart Contract Interface](#smart-contract-interface)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Testing](#testing)
- [Deployment](#deployment)
- [Security Considerations](#security-considerations)
- [License](#license)

---

## Overview

Nebula Predict Wave revolutionizes prediction markets by leveraging Fully Homomorphic Encryption (FHE) to ensure complete privacy of player predictions until after the betting period closes. This eliminates the common problem of "front-running" and information leakage that plagues traditional prediction markets.

### The Problem with Traditional Prediction Markets

In conventional prediction markets, player bets are often visible on-chain, leading to:
- **Information asymmetry**: Early bettors' choices influence later players
- **Front-running**: Sophisticated actors can exploit visible betting patterns
- **Herd behavior**: Players follow the majority instead of their own analysis

### Our Solution

Using Zama's fhEVM technology, Nebula Predict Wave ensures:
- **Complete bet privacy**: All predictions are encrypted until lockTime
- **Fair gameplay**: No player can see others' predictions before committing
- **Trustless settlement**: Random outcomes generated on-chain without oracles
- **Verifiable encryption**: Players can prove their encrypted bets without revealing them

---

## Key Features

| Feature | Description |
|---------|-------------|
| **Encrypted Predictions** | Player picks stored as `euint8` encrypted values using FHE |
| **Aggregate Exposure** | Bull/Bear totals computed homomorphically without revealing individual bets |
| **Multi-Checkpoint Waves** | Support for 2-10 prediction checkpoints per wave |
| **Trustless Settlement** | On-chain random outcome generation using `blockhash` |
| **Fair Prize Distribution** | Winners split the prize pool equally |
| **Refund Mechanism** | Automatic refunds when no winners or wave cancelled |
| **Real-time Tracking** | Transaction status monitoring with blockchain explorer links |

---

## How It Works

### Wave Lifecycle

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           WAVE LIFECYCLE                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  1. CREATE          2. BETTING           3. LOCKED          4. SETTLED      │
│  ────────          ──────────           ────────          ─────────         │
│                                                                              │
│  Wave Created  →   Players Submit   →   No More Bets  →   Results Generated │
│  with params       Encrypted Picks      Reveal Phase      Winners Claim     │
│                                                                              │
│  ┌──────────┐     ┌──────────┐        ┌──────────┐      ┌──────────┐       │
│  │ entryFee │     │ euint8[] │        │ Decrypt  │      │ Compare  │       │
│  │ duration │     │ inputProof│       │ Exposures│      │ Picks vs │       │
│  │ labels[] │     │ ETH value │       │ & Picks  │      │ Results  │       │
│  └──────────┘     └──────────┘        └──────────┘      └──────────┘       │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### User Flow

1. **Connect Wallet**: Connect via MetaMask, WalletConnect, or other supported wallets
2. **Browse Markets**: View active prediction waves for various assets (BTC, ETH, SOL, etc.)
3. **Make Predictions**: Select Bull or Bear for each checkpoint
4. **Encrypt & Submit**: FHE SDK encrypts your picks before blockchain submission
5. **Wait for Lock**: Once lockTime passes, betting closes
6. **Settlement**: Contract generates random outcomes and determines winners
7. **Claim Rewards**: Winners claim their share of the prize pool

---

## Game Mechanics

### Prediction Options

| Option | Value | Meaning |
|--------|-------|---------|
| **Bullish** | `0` | Predict price will go up |
| **Bearish** | `1` | Predict price will go down |

### Wave Parameters

| Parameter | Constraint | Description |
|-----------|------------|-------------|
| `entryFee` | >= 0.001 ETH | Cost to enter the wave |
| `duration` | 20 min - 10 days | Time until betting closes |
| `checkpoints` | 2-10 labels | Number of prediction points |

### Winning Conditions

- Player must correctly predict **ALL** checkpoints
- Multiple winners split the prize pool equally
- If **no winners**: All players receive refunds (pushAll mode)

### Example Scenario

```
Wave: "Weekly BTC/ETH/SOL Prediction"
Entry Fee: 0.01 ETH
Checkpoints: ["BTC", "ETH", "SOL"]
Prize Pool: 1.0 ETH (100 players)

Player A picks: [Bull, Bear, Bull] → Encrypted on-chain
Player B picks: [Bear, Bear, Bull] → Encrypted on-chain

After lockTime:
Random Results: [Bull, Bear, Bull]

Player A: WINNER (3/3 correct)
Player B: LOSER (2/3 correct)

If only Player A wins: Receives 1.0 ETH
If 4 players win: Each receives 0.25 ETH
```

---

## Technical Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND (React + Vite)                         │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │   Wagmi     │  │  RainbowKit │  │  Zama FHE   │  │  React      │        │
│  │   Hooks     │  │  Wallet     │  │  Relayer    │  │  Query      │        │
│  │   v3.0.1    │  │  v2.2.9     │  │  SDK        │  │  v5.x       │        │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘        │
│         │                │                │                │                │
│         └────────────────┼────────────────┼────────────────┘                │
│                          │                │                                  │
│                          ▼                ▼                                  │
│                    ┌─────────────────────────────────┐                      │
│                    │     Custom React Hooks          │                      │
│                    │  useEnterWave, useWaveSummary   │                      │
│                    └─────────────────────────────────┘                      │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    │ JSON-RPC / FHE Encrypted Payloads
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         ETHEREUM SEPOLIA TESTNET                             │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                    NebulaPredictWave Contract                        │   │
│  ├─────────────────────────────────────────────────────────────────────┤   │
│  │  Storage:                                                            │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                  │   │
│  │  │   Waves     │  │   Entries   │  │  Checkpoints│                  │   │
│  │  │  mapping    │  │  mapping    │  │  (euint64)  │                  │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘                  │   │
│  │                                                                      │   │
│  │  FHE Operations:                                                     │   │
│  │  • FHE.fromExternal() - Import encrypted inputs                      │   │
│  │  • FHE.add/sub()      - Update encrypted exposures                   │   │
│  │  • FHE.eq/select()    - Conditional logic on encrypted data          │   │
│  │  • FHE.allow()        - Grant decryption permissions                 │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                    │                                        │
│                                    ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                      Zama FHE Coprocessor                            │   │
│  │  • Encrypted computation execution                                   │   │
│  │  • Public decryption with proofs                                     │   │
│  │  • Threshold decryption network                                      │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Data Flow

```
┌──────────┐    Encrypt Picks     ┌──────────────┐    Submit TX      ┌──────────┐
│  Player  │ ──────────────────► │  FHE SDK     │ ────────────────► │ Contract │
│  (UI)    │    [0,1,0,1]        │  (Browser)   │   euint8[] +      │ (Sepolia)│
└──────────┘                      └──────────────┘   inputProof      └──────────┘
                                                                           │
                                                                           │ Store
                                                                           ▼
┌──────────┐    Show Results      ┌──────────────┐   Read Events    ┌──────────┐
│  Player  │ ◄────────────────── │  Frontend    │ ◄──────────────── │  Events  │
│  (UI)    │   Winner/Loser      │  (Hooks)     │   WaveSettled    │  Logs    │
└──────────┘                      └──────────────┘                   └──────────┘
```

---

## FHE Implementation Details

### Encrypted Data Types

| Type | Usage | Description |
|------|-------|-------------|
| `euint8` | Player picks | Encrypted 8-bit integer (0=Bull, 1=Bear) |
| `euint64` | Exposure totals | Encrypted 64-bit counters for bull/bear |
| `ebool` | Comparisons | Encrypted boolean for conditional logic |
| `externalEuint8` | Input handling | External encrypted input from SDK |

### FHE Operations in Contract

```solidity
// Import encrypted pick from external input
euint8 encPick = FHE.fromExternal(encryptedPicks[i], inputProof);

// Encrypted comparison
ebool isBull = FHE.eq(encPick, FHE.asEuint8(0));

// Conditional encrypted increment
euint64 bullIncrement = FHE.select(isBull, FHE.asEuint64(1), FHE.asEuint64(0));

// Homomorphic addition (encrypted + encrypted)
cp.bullExposure = FHE.add(cp.bullExposure, bullIncrement);

// Grant access permissions
FHE.allowThis(encPick);
FHE.allow(encPick, msg.sender);
```

### Encryption Flow (Frontend)

```typescript
// 1. Initialize FHE SDK
const sdk = window.RelayerSDK;
await sdk.initSDK();
const instance = await sdk.createInstance({ ...SepoliaConfig, network: provider });

// 2. Create encrypted input
const input = instance.createEncryptedInput(contractAddress, userAddress);
input.add8(0);  // Bull
input.add8(1);  // Bear
input.add8(0);  // Bull

// 3. Encrypt and get handles + proof
const { handles, inputProof } = await input.encrypt();

// 4. Submit to contract
await contract.enterReplicaWave(waveId, handles, inputProof, { value: entryFee });
```

### Decryption Flow

```typescript
// 1. Request public decryption (after lockTime)
await contract.requestReplicaExposureReveal(waveId);

// 2. Use RelayerSDK to decrypt
const result = await instance.publicDecrypt(handles);

// 3. Submit decrypted values with proof
await contract.submitReplicaExposureReveal(
  waveId,
  result.abiEncoded,
  result.proof
);
```

---

## Smart Contract Interface

### Core Functions

```solidity
// Wave Management
function createReplicaWave(
    string memory waveId,
    uint256 entryFee,
    uint256 duration,
    string[] memory labels
) external;

function cancelReplicaWave(string memory waveId) external;

// Player Actions
function enterReplicaWave(
    string memory waveId,
    externalEuint8[] calldata encryptedPicks,
    bytes calldata inputProof
) external payable;

function adjustReplicaEntry(
    string memory waveId,
    externalEuint8[] calldata newEncryptedPicks,
    bytes calldata inputProof
) external;

// Reveal & Settlement
function requestReplicaExposureReveal(string memory waveId) external;
function submitReplicaExposureReveal(
    string memory waveId,
    bytes calldata abiEncodedTotals,
    bytes calldata decryptionProof
) external;

function requestReplicaPicksReveal(string memory waveId) external;
function submitReplicaPicksReveal(
    string memory waveId,
    bytes calldata abiEncodedPicks,
    bytes calldata decryptionProof
) external;

function settleReplicaWave(string memory waveId) external;

// Claims
function claimReplicaPrize(string memory waveId) external;
function claimReplicaRefund(string memory waveId) external;

// Views
function listReplicaWaves() external view returns (string[] memory);
function getReplicaWave(string memory waveId) external view returns (...);
function getReplicaCheckpoints(string memory waveId) external view returns (Checkpoint[] memory);
function getReplicaPlayers(string memory waveId) external view returns (address[] memory);
```

### Events

```solidity
event WaveCreated(string indexed waveId, address indexed creator, uint256 entryFee, uint256 lockTime);
event EntrySubmitted(string indexed waveId, address indexed player);
event EntryAdjusted(string indexed waveId, address indexed player);
event ExposureRevealRequested(string indexed waveId, bytes32[] handles);
event ExposureRevealed(string indexed waveId, uint256 count);
event PicksRevealRequested(string indexed waveId, uint256 playerCount);
event PicksRevealed(string indexed waveId);
event WaveSettled(string indexed waveId, bool pushAll, uint256 winnerCount);
event WaveCancelled(string indexed waveId);
event PrizeClaimed(string indexed waveId, address indexed player, uint256 amount);
event RefundClaimed(string indexed waveId, address indexed player, uint256 amount);
```

### Custom Errors

```solidity
error WaveExists();          // Wave ID already taken
error WaveMissing();         // Wave does not exist
error InvalidCheckpoints();  // Checkpoints count out of [2,10]
error InvalidFee();          // Entry fee too low or payment mismatch
error InvalidDuration();     // Duration not in [20min, 10days]
error InvalidPick();         // Picks count mismatch
error AlreadyEntered();      // Player already in wave
error EntryNotFound();       // No entry to adjust
error Locked();              // Wave is locked/cancelled
error RevealInProgress();    // Reveal already started
error RevealNotPending();    // No pending reveal
error NotSettled();          // Wave not settled
error NotWinner();           // Player did not win
error AlreadyClaimed();      // Already claimed
error NotRefundable();       // Refund conditions not met
error PicksNotRevealed();    // Must reveal picks first
```

---

## Technology Stack

### Smart Contracts

| Package | Version | Purpose |
|---------|---------|---------|
| `@fhevm/solidity` | ^0.9.1 | Zama FHE Solidity library |
| `hardhat` | ^2.22.0 | Development framework |
| `@nomicfoundation/hardhat-toolbox` | ^5.0.0 | Hardhat plugins |
| `ethers` | ^6.13.4 | Ethereum library |
| `dotenv` | ^16.4.5 | Environment variables |

### Frontend

| Package | Version | Purpose |
|---------|---------|---------|
| `react` | ^18.3.1 | UI framework |
| `vite` | ^5.4.19 | Build tool |
| `typescript` | ^5.8.3 | Type safety |
| `wagmi` | ^3.0.1 | React hooks for Ethereum |
| `viem` | ^2.39.3 | TypeScript Ethereum library |
| `@rainbow-me/rainbowkit` | ^2.2.9 | Wallet connection UI |
| `@tanstack/react-query` | ^5.83.0 | Data fetching/caching |
| `tailwindcss` | ^3.4.17 | Styling |
| `framer-motion` | ^12.23.24 | Animations |
| `lucide-react` | ^0.462.0 | Icons |
| `recharts` | ^2.15.4 | Charts |

### FHE SDK

| Component | Description |
|-----------|-------------|
| `RelayerSDK` | Browser-based FHE encryption SDK |
| `SepoliaConfig` | Pre-configured Sepolia network settings |
| `createEncryptedInput` | Creates encrypted input builder |
| `publicDecrypt` | Decrypts values with threshold network |

---

## Project Structure

```
NebulaPredictWave/
├── contracts/
│   └── NebulaPredictWave.sol    # Main FHE smart contract
├── frontend/
│   ├── src/
│   │   ├── components/          # React components
│   │   │   ├── ui/              # Shadcn UI components
│   │   │   └── markets/         # Market-specific components
│   │   ├── hooks/               # Custom React hooks
│   │   │   ├── useEnterWave.ts  # Wave entry hook
│   │   │   └── useWaveSummary.ts# Wave data hook
│   │   ├── lib/
│   │   │   └── fhe.ts           # FHE SDK wrapper
│   │   ├── config/
│   │   │   ├── wagmi.ts         # Wagmi configuration
│   │   │   ├── contracts.ts     # Contract addresses & ABIs
│   │   │   └── assets.ts        # Asset configurations
│   │   ├── pages/               # Page components
│   │   │   ├── Index.tsx        # Home page
│   │   │   └── MarketDetail.tsx # Market detail page
│   │   └── types/               # TypeScript types
│   ├── index.html               # Entry HTML with FHE SDK script
│   ├── vercel.json              # Vercel SPA routing
│   └── package.json             # Frontend dependencies
├── scripts/
│   └── deploy.cjs               # Deployment script
├── test/
│   ├── NebulaPredictWave.test.cjs       # Unit tests
│   ├── NebulaPredictWave.integration.cjs # Integration tests
│   └── NebulaPredictWave.events.cjs     # Event/error tests
├── hardhat.config.cjs           # Hardhat configuration
├── package.json                 # Root dependencies
└── README.md                    # This file
```

---

## Getting Started

### Prerequisites

- Node.js >= 18.x
- npm >= 9.x
- MetaMask or compatible Web3 wallet
- Sepolia testnet ETH ([Faucet](https://sepoliafaucet.com/))

### Installation

```bash
# Clone the repository
git clone https://github.com/your-repo/NebulaPredictWave.git
cd NebulaPredictWave

# Install root dependencies (smart contracts)
npm install

# Install frontend dependencies
cd frontend
npm install
```

### Environment Setup

```bash
# Root .env (for contract deployment)
cp .env.example .env
# Edit .env with your values:
# SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
# PRIVATE_KEY=your_private_key_here
```

### Running Locally

```bash
# Compile contracts
npm run compile

# Run tests
npm test

# Start frontend development server
cd frontend
npm run dev
```

### Accessing the App

1. Open `http://localhost:5173` in your browser
2. Connect your wallet (ensure you're on Sepolia testnet)
3. Get test ETH from a Sepolia faucet
4. Start predicting!

---

## Testing

### Unit Tests

```bash
# Run all tests
npm test

# Expected output:
# 58 passing
# 14 pending (Sepolia integration tests)
```

### Test Coverage

| Test File | Description |
|-----------|-------------|
| `NebulaPredictWave.test.cjs` | Core logic unit tests |
| `NebulaPredictWave.integration.cjs` | Sepolia network integration tests |
| `NebulaPredictWave.events.cjs` | Events and errors documentation tests |

### Integration Tests (Sepolia)

```bash
# Set contract address and run integration tests
NEBULA_PREDICT_WAVE_ADDRESS=0x... npx hardhat test test/NebulaPredictWave.integration.cjs --network sepolia
```

---

## Deployment

### Smart Contract Deployment

```bash
# Deploy to Sepolia
npm run deploy

# Or manually:
SEPOLIA_RPC_URL="https://ethereum-sepolia-rpc.publicnode.com" \
PRIVATE_KEY="your_key" \
npx hardhat run scripts/deploy.cjs --network sepolia
```

### Frontend Deployment (Vercel)

```bash
cd frontend

# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

---

## Security Considerations

### FHE Security

- All player predictions are encrypted using Zama's fhEVM
- Encryption keys are managed by the threshold decryption network
- No single party can decrypt without network consensus

### Smart Contract Security

- No admin keys or privileged functions
- Settlement uses on-chain randomness (blockhash)
- Reentrancy protection via state updates before transfers
- Custom errors for gas-efficient reverts

### Frontend Security

- FHE SDK loaded from official Zama CDN
- No private keys stored in frontend
- All sensitive operations require wallet signature

### Known Limitations

- `blockhash` randomness is predictable by miners (acceptable for low-stakes games)
- FHE operations have higher gas costs than plaintext
- Decryption requires network availability

---

## License

MIT License - see [LICENSE](LICENSE) for details.

---

## Contributing

Contributions are welcome! Please read our contributing guidelines and submit pull requests to our repository.

## Support

- **Issues**: [GitHub Issues](https://github.com/your-repo/NebulaPredictWave/issues)
- **Documentation**: [Zama fhEVM Docs](https://docs.zama.ai/fhevm)
- **Community**: [Zama Discord](https://discord.gg/zama)

---

Built with Zama fhEVM - Bringing privacy to Ethereum through Fully Homomorphic Encryption.

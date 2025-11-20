// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import { FHE, ebool, euint8, euint64, externalEuint8 } from "@fhevm/solidity/lib/FHE.sol";
import { ZamaEthereumConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

/**
 * @title Nebula Predict Wave
 * @notice User-driven wave prediction pool with FULLY ENCRYPTED picks using FHE.
 *         Players submit encrypted predictions that remain private until after lockTime.
 */
contract NebulaPredictWave is ZamaEthereumConfig {
    enum Option {
        Bullish,  // 0
        Bearish   // 1
    }

    struct Checkpoint {
        string label;
        euint64 bullExposure;  // encrypted total bulls
        euint64 bearExposure;  // encrypted total bears
        uint64 revealedBull;   // revealed after exposure decrypt
        uint64 revealedBear;   // revealed after exposure decrypt
        uint256 picksBull;     // PUBLIC count (for UI display)
        uint256 picksBear;     // PUBLIC count (for UI display)
    }

    struct Wave {
        bool exists;
        string waveId;
        address creator;
        uint256 entryFee;
        uint256 lockTime;
        uint256 prizePool;
        bool cancelled;
        bool settled;
        bool revealPending;
        bool exposuresReady;
        bool picksRevealed;    // NEW: tracks if picks have been decrypted
        bool pushAll;
        uint256 winnerCount;
        Checkpoint[] checkpoints;
        uint8[] finalResults;
        address[] players;
    }

    struct WaveEntry {
        bool exists;
        bool claimed;
        euint8[] encryptedPicks;  // ENCRYPTED picks using FHE
        uint8[] revealedPicks;    // revealed after lockTime
    }

    struct RevealRequest {
        bytes32[] handles;
        bool pending;
    }

    mapping(string => Wave) private waves;
    mapping(string => mapping(address => WaveEntry)) private entries;
    mapping(string => RevealRequest) private revealRequests;
    string[] private waveIds;

    uint256 public constant MIN_ENTRY_FEE = 0.001 ether;
    uint256 public constant MIN_DURATION = 20 minutes;
    uint256 public constant MAX_DURATION = 10 days;
    uint8 public constant MAX_CHECKPOINTS = 10;
    uint8 public constant MIN_CHECKPOINTS = 2;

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

    error WaveExists();
    error WaveMissing();
    error InvalidCheckpoints();
    error InvalidFee();
    error InvalidDuration();
    error InvalidPick();
    error AlreadyEntered();
    error EntryNotFound();
    error Locked();
    error RevealInProgress();
    error RevealNotPending();
    error NotSettled();
    error NotWinner();
    error AlreadyClaimed();
    error NotRefundable();
    error ExposureNotReady();
    error PicksNotRevealed();

    /** ------------------ Creation ------------------ */

    function createReplicaWave(
        string memory waveId,
        uint256 entryFee,
        uint256 duration,
        string[] memory labels
    ) external {
        if (waves[waveId].exists) revert WaveExists();
        if (entryFee < MIN_ENTRY_FEE) revert InvalidFee();
        if (duration < MIN_DURATION || duration > MAX_DURATION) revert InvalidDuration();
        if (labels.length < MIN_CHECKPOINTS || labels.length > MAX_CHECKPOINTS) revert InvalidCheckpoints();

        Wave storage wave = waves[waveId];
        wave.exists = true;
        wave.waveId = waveId;
        wave.creator = msg.sender;
        wave.entryFee = entryFee;
        wave.lockTime = block.timestamp + duration;

        for (uint256 i = 0; i < labels.length; i++) {
            Checkpoint storage cp = wave.checkpoints.push();
            cp.label = labels[i];
            cp.bullExposure = FHE.asEuint64(0);
            cp.bearExposure = FHE.asEuint64(0);
            FHE.allowThis(cp.bullExposure);
            FHE.allowThis(cp.bearExposure);
        }

        waveIds.push(waveId);
        emit WaveCreated(waveId, msg.sender, entryFee, wave.lockTime);
    }

    /** ------------------ Participation with ENCRYPTED picks ------------------ */

    function enterReplicaWave(
        string memory waveId,
        externalEuint8[] calldata encryptedPicks,
        bytes calldata inputProof
    ) external payable {
        Wave storage wave = waves[waveId];
        if (!wave.exists) revert WaveMissing();
        if (wave.cancelled) revert Locked();
        if (block.timestamp >= wave.lockTime) revert Locked();
        if (encryptedPicks.length != wave.checkpoints.length) revert InvalidPick();
        if (msg.value != wave.entryFee) revert InvalidFee();

        WaveEntry storage entry = entries[waveId][msg.sender];
        if (entry.exists) revert AlreadyEntered();

        // Convert externalEuint8 to euint8 using inputProof and store encrypted picks
        for (uint256 i = 0; i < encryptedPicks.length; i++) {
            euint8 encPick = FHE.fromExternal(encryptedPicks[i], inputProof);
            entry.encryptedPicks.push(encPick);

            // Allow contract to operate on this encrypted value
            FHE.allowThis(encPick);
            // Allow the player to read their own encrypted pick
            FHE.allow(encPick, msg.sender);

            // Update exposure: add 1 to bull if pick==0, add 1 to bear if pick==1
            // Using FHE.select: select(condition, valueIfTrue, valueIfFalse)
            Checkpoint storage cp = wave.checkpoints[i];

            // If pick == 0 (bull), add 1 to bullExposure, else add 0
            ebool isBull = FHE.eq(encPick, FHE.asEuint8(0));
            euint64 bullIncrement = FHE.select(isBull, FHE.asEuint64(1), FHE.asEuint64(0));
            cp.bullExposure = FHE.add(cp.bullExposure, bullIncrement);

            // If pick == 1 (bear), add 1 to bearExposure, else add 0
            ebool isBear = FHE.eq(encPick, FHE.asEuint8(1));
            euint64 bearIncrement = FHE.select(isBear, FHE.asEuint64(1), FHE.asEuint64(0));
            cp.bearExposure = FHE.add(cp.bearExposure, bearIncrement);

            FHE.allowThis(cp.bullExposure);
            FHE.allowThis(cp.bearExposure);
        }

        entry.exists = true;
        entry.claimed = false;

        wave.prizePool += msg.value;
        wave.players.push(msg.sender);

        emit EntrySubmitted(waveId, msg.sender);
    }

    function adjustReplicaEntry(
        string memory waveId,
        externalEuint8[] calldata newEncryptedPicks,
        bytes calldata inputProof
    ) external {
        Wave storage wave = waves[waveId];
        if (!wave.exists) revert WaveMissing();
        if (wave.cancelled) revert Locked();
        if (block.timestamp >= wave.lockTime) revert Locked();
        if (newEncryptedPicks.length != wave.checkpoints.length) revert InvalidPick();

        WaveEntry storage entry = entries[waveId][msg.sender];
        if (!entry.exists) revert EntryNotFound();

        // Subtract old picks from exposure
        for (uint256 i = 0; i < entry.encryptedPicks.length; i++) {
            euint8 oldPick = entry.encryptedPicks[i];
            Checkpoint storage cp = wave.checkpoints[i];

            // If old pick was bull (0), subtract 1 from bullExposure
            ebool wasBull = FHE.eq(oldPick, FHE.asEuint8(0));
            euint64 bullDecrement = FHE.select(wasBull, FHE.asEuint64(1), FHE.asEuint64(0));
            cp.bullExposure = FHE.sub(cp.bullExposure, bullDecrement);

            // If old pick was bear (1), subtract 1 from bearExposure
            ebool wasBear = FHE.eq(oldPick, FHE.asEuint8(1));
            euint64 bearDecrement = FHE.select(wasBear, FHE.asEuint64(1), FHE.asEuint64(0));
            cp.bearExposure = FHE.sub(cp.bearExposure, bearDecrement);

            FHE.allowThis(cp.bullExposure);
            FHE.allowThis(cp.bearExposure);
        }

        // Clear old picks
        delete entry.encryptedPicks;

        // Add new encrypted picks
        for (uint256 i = 0; i < newEncryptedPicks.length; i++) {
            euint8 encPick = FHE.fromExternal(newEncryptedPicks[i], inputProof);
            entry.encryptedPicks.push(encPick);

            FHE.allowThis(encPick);
            FHE.allow(encPick, msg.sender);

            Checkpoint storage cp = wave.checkpoints[i];

            // If new pick is bull (0), add 1 to bullExposure
            ebool isBull = FHE.eq(encPick, FHE.asEuint8(0));
            euint64 bullIncrement = FHE.select(isBull, FHE.asEuint64(1), FHE.asEuint64(0));
            cp.bullExposure = FHE.add(cp.bullExposure, bullIncrement);

            // If new pick is bear (1), add 1 to bearExposure
            ebool isBear = FHE.eq(encPick, FHE.asEuint8(1));
            euint64 bearIncrement = FHE.select(isBear, FHE.asEuint64(1), FHE.asEuint64(0));
            cp.bearExposure = FHE.add(cp.bearExposure, bearIncrement);

            FHE.allowThis(cp.bullExposure);
            FHE.allowThis(cp.bearExposure);
        }

        entry.claimed = false;
        emit EntryAdjusted(waveId, msg.sender);
    }

    /** ------------------ Exposure reveal (unchanged) ------------------ */

    function requestReplicaExposureReveal(string memory waveId) external {
        Wave storage wave = waves[waveId];
        if (!wave.exists) revert WaveMissing();
        if (wave.cancelled) revert Locked();
        if (block.timestamp < wave.lockTime) revert Locked();
        if (wave.revealPending || wave.settled || wave.exposuresReady) revert RevealInProgress();

        bytes32[] memory handles = new bytes32[](wave.checkpoints.length * 2);
        uint256 idx = 0;
        for (uint256 i = 0; i < wave.checkpoints.length; i++) {
            FHE.makePubliclyDecryptable(wave.checkpoints[i].bullExposure);
            FHE.makePubliclyDecryptable(wave.checkpoints[i].bearExposure);
            handles[idx++] = FHE.toBytes32(wave.checkpoints[i].bullExposure);
            handles[idx++] = FHE.toBytes32(wave.checkpoints[i].bearExposure);
        }
        RevealRequest storage reveal = revealRequests[waveId];
        reveal.handles = handles;
        reveal.pending = true;

        wave.revealPending = true;
        emit ExposureRevealRequested(waveId, handles);
    }

    function submitReplicaExposureReveal(
        string memory waveId,
        bytes calldata abiEncodedTotals,
        bytes calldata decryptionProof
    ) external {
        Wave storage wave = waves[waveId];
        if (!wave.exists) revert WaveMissing();
        if (wave.exposuresReady) revert RevealInProgress();

        RevealRequest storage reveal = revealRequests[waveId];
        if (!reveal.pending) revert RevealNotPending();

        bytes32[] memory handles = reveal.handles;
        FHE.checkSignatures(handles, abiEncodedTotals, decryptionProof);

        uint64[] memory totals = abi.decode(abiEncodedTotals, (uint64[]));
        require(totals.length == wave.checkpoints.length * 2, "Exposure length mismatch");

        uint256 idx = 0;
        for (uint256 i = 0; i < wave.checkpoints.length; i++) {
            wave.checkpoints[i].revealedBull = totals[idx++];
            wave.checkpoints[i].revealedBear = totals[idx++];
            // Also update public counts
            wave.checkpoints[i].picksBull = wave.checkpoints[i].revealedBull;
            wave.checkpoints[i].picksBear = wave.checkpoints[i].revealedBear;
        }

        wave.revealPending = false;
        wave.exposuresReady = true;
        delete reveal.handles;
        reveal.pending = false;

        emit ExposureRevealed(waveId, totals.length / 2);
    }

    /** ------------------ NEW: Reveal individual picks after lockTime ------------------ */

    function requestReplicaPicksReveal(string memory waveId) external {
        Wave storage wave = waves[waveId];
        if (!wave.exists) revert WaveMissing();
        if (wave.cancelled) revert Locked();
        if (block.timestamp < wave.lockTime) revert Locked();
        if (wave.picksRevealed) revert RevealInProgress();

        uint256 totalPicks = wave.players.length * wave.checkpoints.length;
        bytes32[] memory handles = new bytes32[](totalPicks);
        uint256 idx = 0;

        for (uint256 p = 0; p < wave.players.length; p++) {
            address player = wave.players[p];
            WaveEntry storage entry = entries[waveId][player];

            for (uint256 i = 0; i < entry.encryptedPicks.length; i++) {
                FHE.makePubliclyDecryptable(entry.encryptedPicks[i]);
                handles[idx++] = FHE.toBytes32(entry.encryptedPicks[i]);
            }
        }

        RevealRequest storage reveal = revealRequests[waveId];
        reveal.handles = handles;
        reveal.pending = true;

        emit PicksRevealRequested(waveId, wave.players.length);
    }

    function submitReplicaPicksReveal(
        string memory waveId,
        bytes calldata abiEncodedPicks,
        bytes calldata decryptionProof
    ) external {
        Wave storage wave = waves[waveId];
        if (!wave.exists) revert WaveMissing();
        if (wave.picksRevealed) revert RevealInProgress();

        RevealRequest storage reveal = revealRequests[waveId];
        if (!reveal.pending) revert RevealNotPending();

        bytes32[] memory handles = reveal.handles;
        FHE.checkSignatures(handles, abiEncodedPicks, decryptionProof);

        uint8[] memory allPicks = abi.decode(abiEncodedPicks, (uint8[]));
        uint256 expectedLength = wave.players.length * wave.checkpoints.length;
        require(allPicks.length == expectedLength, "Picks length mismatch");

        uint256 idx = 0;
        for (uint256 p = 0; p < wave.players.length; p++) {
            address player = wave.players[p];
            WaveEntry storage entry = entries[waveId][player];

            for (uint256 i = 0; i < wave.checkpoints.length; i++) {
                entry.revealedPicks.push(allPicks[idx++]);
            }
        }

        wave.picksRevealed = true;
        delete reveal.handles;
        reveal.pending = false;

        emit PicksRevealed(waveId);
    }

    /** ------------------ Settlement (using revealed picks) ------------------ */

    function settleReplicaWave(string memory waveId) external {
        Wave storage wave = waves[waveId];
        if (!wave.exists) revert WaveMissing();
        if (wave.cancelled) revert Locked();
        if (block.timestamp < wave.lockTime) revert Locked();
        if (wave.settled) revert RevealInProgress();
        if (!wave.picksRevealed) revert PicksNotRevealed();

        uint8[] memory outcomes = new uint8[](wave.checkpoints.length);
        for (uint256 i = 0; i < wave.checkpoints.length; i++) {
            bytes32 rand = keccak256(abi.encode(blockhash(block.number - 1), waveId, i));
            outcomes[i] = uint8(uint256(rand) % 2); // 0 bull, 1 bear
        }
        wave.finalResults = outcomes;

        uint256 winners = 0;
        for (uint256 i = 0; i < wave.players.length; i++) {
            if (_isWinningEntry(entries[waveId][wave.players[i]], outcomes)) {
                winners += 1;
            }
        }

        wave.winnerCount = winners;
        wave.pushAll = (winners == 0);
        wave.settled = true;

        emit WaveSettled(waveId, wave.pushAll, winners);
    }

    function cancelReplicaWave(string memory waveId) external {
        Wave storage wave = waves[waveId];
        if (!wave.exists) revert WaveMissing();
        require(msg.sender == wave.creator, "Only creator");
        if (wave.settled) revert RevealInProgress();
        wave.cancelled = true;
        wave.revealPending = false;
        wave.exposuresReady = false;
        wave.picksRevealed = false;
        RevealRequest storage reveal = revealRequests[waveId];
        if (reveal.pending) {
            delete reveal.handles;
            reveal.pending = false;
        }
        emit WaveCancelled(waveId);
    }

    /** ------------------ Claims (unchanged) ------------------ */

    function claimReplicaPrize(string memory waveId) external {
        Wave storage wave = waves[waveId];
        if (!wave.exists) revert WaveMissing();
        if (!wave.settled || wave.cancelled || wave.pushAll) revert NotSettled();

        WaveEntry storage entry = entries[waveId][msg.sender];
        if (!entry.exists) revert NotWinner();
        if (entry.claimed) revert AlreadyClaimed();
        if (!_isWinningEntry(entry, wave.finalResults)) revert NotWinner();

        uint256 winners = wave.winnerCount;
        require(winners > 0, "No winners");
        uint256 payout = wave.prizePool / winners;

        entry.claimed = true;
        (bool sent, ) = payable(msg.sender).call{ value: payout }("");
        require(sent, "transfer failed");

        emit PrizeClaimed(waveId, msg.sender, payout);
    }

    function claimReplicaRefund(string memory waveId) external {
        Wave storage wave = waves[waveId];
        if (!wave.exists) revert WaveMissing();

        WaveEntry storage entry = entries[waveId][msg.sender];
        if (!entry.exists) revert NotRefundable();
        if (entry.claimed) revert AlreadyClaimed();

        bool refundable = wave.cancelled || (wave.settled && wave.pushAll);
        if (!refundable) revert NotRefundable();

        entry.claimed = true;
        (bool sent, ) = payable(msg.sender).call{ value: wave.entryFee }("");
        require(sent, "refund failed");

        emit RefundClaimed(waveId, msg.sender, wave.entryFee);
    }

    /** ------------------ Views ------------------ */

    function listReplicaWaves() external view returns (string[] memory) {
        return waveIds;
    }

    function getReplicaWave(string memory waveId)
        external
        view
        returns (
            address creator,
            uint256 entryFee,
            uint256 lockTime,
            uint256 prizePool,
            bool cancelled,
            bool settled,
            bool revealPending,
            bool exposuresReady,
            bool pushAll,
            uint256 winnerCount
        )
    {
        Wave storage wave = waves[waveId];
        if (!wave.exists) revert WaveMissing();
        return (
            wave.creator,
            wave.entryFee,
            wave.lockTime,
            wave.prizePool,
            wave.cancelled,
            wave.settled,
            wave.revealPending,
            wave.exposuresReady,
            wave.pushAll,
            wave.winnerCount
        );
    }

    function getReplicaCheckpoints(string memory waveId) external view returns (Checkpoint[] memory) {
        Wave storage wave = waves[waveId];
        if (!wave.exists) revert WaveMissing();
        Checkpoint[] memory snapshot = new Checkpoint[](wave.checkpoints.length);
        for (uint256 i = 0; i < wave.checkpoints.length; i++) {
            snapshot[i] = wave.checkpoints[i];
        }
        return snapshot;
    }

    function getReplicaPlayers(string memory waveId) external view returns (address[] memory) {
        Wave storage wave = waves[waveId];
        if (!wave.exists) revert WaveMissing();
        return wave.players;
    }

    /** ------------------ Helpers ------------------ */

    function _isWinningEntry(WaveEntry storage entry, uint8[] memory results) internal view returns (bool) {
        if (!entry.exists) return false;
        if (entry.revealedPicks.length != results.length) return false;
        for (uint256 i = 0; i < results.length; i++) {
            if (entry.revealedPicks[i] != results[i]) {
                return false;
            }
        }
        return true;
    }
}

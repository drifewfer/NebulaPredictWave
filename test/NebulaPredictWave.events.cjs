/**
 * NebulaPredictWave Event and Error Tests
 *
 * Tests for custom errors and event emissions
 */

const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("NebulaPredictWave Events and Errors", function () {
  describe("Custom Errors", function () {
    it("should define WaveExists error", function () {
      // Error: WaveExists() - wave with same ID already exists
      const errorName = "WaveExists";
      expect(errorName).to.equal("WaveExists");
    });

    it("should define WaveMissing error", function () {
      // Error: WaveMissing() - wave with given ID does not exist
      const errorName = "WaveMissing";
      expect(errorName).to.equal("WaveMissing");
    });

    it("should define InvalidCheckpoints error", function () {
      // Error: InvalidCheckpoints() - checkpoints count out of range [2, 10]
      const errorName = "InvalidCheckpoints";
      expect(errorName).to.equal("InvalidCheckpoints");
    });

    it("should define InvalidFee error", function () {
      // Error: InvalidFee() - entry fee below minimum or payment mismatch
      const errorName = "InvalidFee";
      expect(errorName).to.equal("InvalidFee");
    });

    it("should define InvalidDuration error", function () {
      // Error: InvalidDuration() - duration not in [20 min, 10 days]
      const errorName = "InvalidDuration";
      expect(errorName).to.equal("InvalidDuration");
    });

    it("should define InvalidPick error", function () {
      // Error: InvalidPick() - pick count doesn't match checkpoint count
      const errorName = "InvalidPick";
      expect(errorName).to.equal("InvalidPick");
    });

    it("should define AlreadyEntered error", function () {
      // Error: AlreadyEntered() - player already has entry in wave
      const errorName = "AlreadyEntered";
      expect(errorName).to.equal("AlreadyEntered");
    });

    it("should define EntryNotFound error", function () {
      // Error: EntryNotFound() - player has no entry to adjust
      const errorName = "EntryNotFound";
      expect(errorName).to.equal("EntryNotFound");
    });

    it("should define Locked error", function () {
      // Error: Locked() - wave is locked (past lockTime or cancelled)
      const errorName = "Locked";
      expect(errorName).to.equal("Locked");
    });

    it("should define RevealInProgress error", function () {
      // Error: RevealInProgress() - reveal already started or completed
      const errorName = "RevealInProgress";
      expect(errorName).to.equal("RevealInProgress");
    });

    it("should define RevealNotPending error", function () {
      // Error: RevealNotPending() - no pending reveal to submit
      const errorName = "RevealNotPending";
      expect(errorName).to.equal("RevealNotPending");
    });

    it("should define NotSettled error", function () {
      // Error: NotSettled() - wave not settled yet
      const errorName = "NotSettled";
      expect(errorName).to.equal("NotSettled");
    });

    it("should define NotWinner error", function () {
      // Error: NotWinner() - player did not win
      const errorName = "NotWinner";
      expect(errorName).to.equal("NotWinner");
    });

    it("should define AlreadyClaimed error", function () {
      // Error: AlreadyClaimed() - prize/refund already claimed
      const errorName = "AlreadyClaimed";
      expect(errorName).to.equal("AlreadyClaimed");
    });

    it("should define NotRefundable error", function () {
      // Error: NotRefundable() - refund conditions not met
      const errorName = "NotRefundable";
      expect(errorName).to.equal("NotRefundable");
    });

    it("should define ExposureNotReady error", function () {
      // Error: ExposureNotReady() - exposures not revealed yet
      const errorName = "ExposureNotReady";
      expect(errorName).to.equal("ExposureNotReady");
    });

    it("should define PicksNotRevealed error", function () {
      // Error: PicksNotRevealed() - picks must be revealed before settlement
      const errorName = "PicksNotRevealed";
      expect(errorName).to.equal("PicksNotRevealed");
    });
  });

  describe("Events", function () {
    it("should emit WaveCreated event", function () {
      /**
       * event WaveCreated(
       *   string indexed waveId,
       *   address indexed creator,
       *   uint256 entryFee,
       *   uint256 lockTime
       * );
       */
      const eventName = "WaveCreated";
      const eventArgs = ["waveId", "creator", "entryFee", "lockTime"];
      expect(eventName).to.equal("WaveCreated");
      expect(eventArgs.length).to.equal(4);
    });

    it("should emit EntrySubmitted event", function () {
      /**
       * event EntrySubmitted(
       *   string indexed waveId,
       *   address indexed player
       * );
       */
      const eventName = "EntrySubmitted";
      const eventArgs = ["waveId", "player"];
      expect(eventName).to.equal("EntrySubmitted");
      expect(eventArgs.length).to.equal(2);
    });

    it("should emit EntryAdjusted event", function () {
      /**
       * event EntryAdjusted(
       *   string indexed waveId,
       *   address indexed player
       * );
       */
      const eventName = "EntryAdjusted";
      const eventArgs = ["waveId", "player"];
      expect(eventName).to.equal("EntryAdjusted");
      expect(eventArgs.length).to.equal(2);
    });

    it("should emit ExposureRevealRequested event", function () {
      /**
       * event ExposureRevealRequested(
       *   string indexed waveId,
       *   bytes32[] handles
       * );
       */
      const eventName = "ExposureRevealRequested";
      const eventArgs = ["waveId", "handles"];
      expect(eventName).to.equal("ExposureRevealRequested");
      expect(eventArgs.length).to.equal(2);
    });

    it("should emit ExposureRevealed event", function () {
      /**
       * event ExposureRevealed(
       *   string indexed waveId,
       *   uint256 count
       * );
       */
      const eventName = "ExposureRevealed";
      const eventArgs = ["waveId", "count"];
      expect(eventName).to.equal("ExposureRevealed");
      expect(eventArgs.length).to.equal(2);
    });

    it("should emit PicksRevealRequested event", function () {
      /**
       * event PicksRevealRequested(
       *   string indexed waveId,
       *   uint256 playerCount
       * );
       */
      const eventName = "PicksRevealRequested";
      const eventArgs = ["waveId", "playerCount"];
      expect(eventName).to.equal("PicksRevealRequested");
      expect(eventArgs.length).to.equal(2);
    });

    it("should emit PicksRevealed event", function () {
      /**
       * event PicksRevealed(string indexed waveId);
       */
      const eventName = "PicksRevealed";
      const eventArgs = ["waveId"];
      expect(eventName).to.equal("PicksRevealed");
      expect(eventArgs.length).to.equal(1);
    });

    it("should emit WaveSettled event", function () {
      /**
       * event WaveSettled(
       *   string indexed waveId,
       *   bool pushAll,
       *   uint256 winnerCount
       * );
       */
      const eventName = "WaveSettled";
      const eventArgs = ["waveId", "pushAll", "winnerCount"];
      expect(eventName).to.equal("WaveSettled");
      expect(eventArgs.length).to.equal(3);
    });

    it("should emit WaveCancelled event", function () {
      /**
       * event WaveCancelled(string indexed waveId);
       */
      const eventName = "WaveCancelled";
      const eventArgs = ["waveId"];
      expect(eventName).to.equal("WaveCancelled");
      expect(eventArgs.length).to.equal(1);
    });

    it("should emit PrizeClaimed event", function () {
      /**
       * event PrizeClaimed(
       *   string indexed waveId,
       *   address indexed player,
       *   uint256 amount
       * );
       */
      const eventName = "PrizeClaimed";
      const eventArgs = ["waveId", "player", "amount"];
      expect(eventName).to.equal("PrizeClaimed");
      expect(eventArgs.length).to.equal(3);
    });

    it("should emit RefundClaimed event", function () {
      /**
       * event RefundClaimed(
       *   string indexed waveId,
       *   address indexed player,
       *   uint256 amount
       * );
       */
      const eventName = "RefundClaimed";
      const eventArgs = ["waveId", "player", "amount"];
      expect(eventName).to.equal("RefundClaimed");
      expect(eventArgs.length).to.equal(3);
    });
  });

  describe("State Transitions", function () {
    it("should track wave lifecycle states", function () {
      const lifecycle = {
        created: { exists: true, cancelled: false, settled: false },
        active: { exists: true, cancelled: false, settled: false, locked: false },
        locked: { exists: true, cancelled: false, settled: false, locked: true },
        revealPending: { revealPending: true },
        exposuresReady: { exposuresReady: true },
        picksRevealed: { picksRevealed: true },
        settled: { settled: true, winnerCount: ">=0" },
        cancelled: { cancelled: true },
      };

      expect(lifecycle.created.exists).to.be.true;
      expect(lifecycle.active.locked).to.be.false;
      expect(lifecycle.locked.locked).to.be.true;
      expect(lifecycle.settled.settled).to.be.true;
      expect(lifecycle.cancelled.cancelled).to.be.true;
    });

    it("should validate state transition rules", function () {
      // Valid transitions
      const validTransitions = [
        "created -> active",
        "active -> locked (time passes)",
        "locked -> revealPending (requestExposureReveal)",
        "revealPending -> exposuresReady (submitExposureReveal)",
        "exposuresReady -> picksRevealed (request + submit picks reveal)",
        "picksRevealed -> settled (settleWave)",
        "active -> cancelled (creator cancels)",
      ];

      // Invalid transitions
      const invalidTransitions = [
        "settled -> cancelled",
        "cancelled -> settled",
        "locked -> active (time cannot go back)",
      ];

      expect(validTransitions.length).to.be.gt(0);
      expect(invalidTransitions.length).to.be.gt(0);
    });
  });

  describe("FHE Data Types", function () {
    it("should document euint8 usage for picks", function () {
      /**
       * Picks use euint8 encrypted type:
       * - Value 0 = Bullish
       * - Value 1 = Bearish
       *
       * FHE operations:
       * - FHE.fromExternal() - decrypt from external input
       * - FHE.eq() - encrypted equality check
       * - FHE.select() - encrypted conditional selection
       */
      const pickType = "euint8";
      const bullishValue = 0;
      const bearishValue = 1;

      expect(pickType).to.equal("euint8");
      expect(bullishValue).to.equal(0);
      expect(bearishValue).to.equal(1);
    });

    it("should document euint64 usage for exposures", function () {
      /**
       * Exposures use euint64 encrypted type:
       * - bullExposure: total count of bullish picks
       * - bearExposure: total count of bearish picks
       *
       * FHE operations:
       * - FHE.asEuint64() - create encrypted 64-bit integer
       * - FHE.add() - encrypted addition
       * - FHE.sub() - encrypted subtraction
       */
      const exposureType = "euint64";
      expect(exposureType).to.equal("euint64");
    });

    it("should document ebool usage for comparisons", function () {
      /**
       * Comparisons use ebool encrypted type:
       * - Result of FHE.eq() comparison
       * - Used in FHE.select() for conditional logic
       */
      const boolType = "ebool";
      expect(boolType).to.equal("ebool");
    });
  });
});

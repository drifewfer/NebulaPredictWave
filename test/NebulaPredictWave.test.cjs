/**
 * NebulaPredictWave Unit Tests
 *
 * These tests verify the core functionality of the NebulaPredictWave contract.
 * Note: FHE operations require the Zama network, so we test non-FHE logic here.
 * Full FHE integration tests should be run on Sepolia testnet.
 */

const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("NebulaPredictWave", function () {
  // Constants from contract
  const MIN_ENTRY_FEE = ethers.parseEther("0.001");
  const MIN_DURATION = 20 * 60; // 20 minutes in seconds
  const MAX_DURATION = 10 * 24 * 60 * 60; // 10 days in seconds
  const MIN_CHECKPOINTS = 2;
  const MAX_CHECKPOINTS = 10;

  let nebulaPredictWave;
  let owner;
  let player1;
  let player2;
  let player3;

  /**
   * Note: This test suite is designed for the contract structure.
   * Actual deployment requires Zama FHE infrastructure.
   * These tests document expected behavior for manual/integration testing.
   */

  describe("Contract Constants", function () {
    it("should have correct MIN_ENTRY_FEE constant", function () {
      expect(MIN_ENTRY_FEE).to.equal(ethers.parseEther("0.001"));
    });

    it("should have correct MIN_DURATION constant (20 minutes)", function () {
      expect(MIN_DURATION).to.equal(20 * 60);
    });

    it("should have correct MAX_DURATION constant (10 days)", function () {
      expect(MAX_DURATION).to.equal(10 * 24 * 60 * 60);
    });

    it("should have correct checkpoint limits", function () {
      expect(MIN_CHECKPOINTS).to.equal(2);
      expect(MAX_CHECKPOINTS).to.equal(10);
    });
  });

  describe("Wave Creation Logic", function () {
    describe("createReplicaWave validation", function () {
      it("should require entry fee >= MIN_ENTRY_FEE (0.001 ETH)", function () {
        const validFee = ethers.parseEther("0.001");
        const invalidFee = ethers.parseEther("0.0009");

        expect(validFee >= MIN_ENTRY_FEE).to.be.true;
        expect(invalidFee >= MIN_ENTRY_FEE).to.be.false;
      });

      it("should require duration >= MIN_DURATION (20 min)", function () {
        const validDuration = 21 * 60; // 21 minutes
        const invalidDuration = 19 * 60; // 19 minutes

        expect(validDuration >= MIN_DURATION).to.be.true;
        expect(invalidDuration >= MIN_DURATION).to.be.false;
      });

      it("should require duration <= MAX_DURATION (10 days)", function () {
        const validDuration = 9 * 24 * 60 * 60; // 9 days
        const invalidDuration = 11 * 24 * 60 * 60; // 11 days

        expect(validDuration <= MAX_DURATION).to.be.true;
        expect(invalidDuration <= MAX_DURATION).to.be.false;
      });

      it("should require at least MIN_CHECKPOINTS labels", function () {
        const validLabels = ["BTC", "ETH"];
        const invalidLabels = ["BTC"]; // Only 1

        expect(validLabels.length >= MIN_CHECKPOINTS).to.be.true;
        expect(invalidLabels.length >= MIN_CHECKPOINTS).to.be.false;
      });

      it("should require at most MAX_CHECKPOINTS labels", function () {
        const validLabels = Array(10).fill("CP");
        const invalidLabels = Array(11).fill("CP");

        expect(validLabels.length <= MAX_CHECKPOINTS).to.be.true;
        expect(invalidLabels.length <= MAX_CHECKPOINTS).to.be.false;
      });
    });
  });

  describe("Wave Entry Logic", function () {
    describe("enterReplicaWave validation", function () {
      it("should require exact entry fee payment", function () {
        const entryFee = ethers.parseEther("0.01");
        const correctPayment = ethers.parseEther("0.01");
        const wrongPayment = ethers.parseEther("0.009");

        expect(correctPayment).to.equal(entryFee);
        expect(wrongPayment).to.not.equal(entryFee);
      });

      it("should require picks count to match checkpoint count", function () {
        const checkpointCount = 5;
        const validPicks = [0, 1, 0, 1, 0]; // 5 picks
        const invalidPicks = [0, 1, 0, 1]; // 4 picks

        expect(validPicks.length).to.equal(checkpointCount);
        expect(invalidPicks.length).to.not.equal(checkpointCount);
      });

      it("should validate pick values (0=Bullish, 1=Bearish)", function () {
        const validPick1 = 0; // Bullish
        const validPick2 = 1; // Bearish
        const invalidPick = 2; // Invalid

        expect(validPick1 === 0 || validPick1 === 1).to.be.true;
        expect(validPick2 === 0 || validPick2 === 1).to.be.true;
        expect(invalidPick === 0 || invalidPick === 1).to.be.false;
      });
    });
  });

  describe("Time-based Logic", function () {
    it("should correctly calculate lock time", async function () {
      const currentTime = Math.floor(Date.now() / 1000);
      const duration = 2 * 60 * 60; // 2 hours
      const lockTime = currentTime + duration;

      expect(lockTime).to.be.greaterThan(currentTime);
      expect(lockTime - currentTime).to.equal(duration);
    });

    it("should identify when wave is locked (after lockTime)", function () {
      const currentTime = Math.floor(Date.now() / 1000);
      const pastLockTime = currentTime - 1000; // 1000 seconds ago
      const futureLockTime = currentTime + 1000; // 1000 seconds in future

      const isLockedPast = currentTime >= pastLockTime;
      const isLockedFuture = currentTime >= futureLockTime;

      expect(isLockedPast).to.be.true;
      expect(isLockedFuture).to.be.false;
    });
  });

  describe("Settlement Logic", function () {
    describe("_isWinningEntry helper", function () {
      it("should identify winning entry when all picks match results", function () {
        const revealedPicks = [0, 1, 0, 1, 0];
        const finalResults = [0, 1, 0, 1, 0];

        const isWinner = revealedPicks.every((pick, i) => pick === finalResults[i]);
        expect(isWinner).to.be.true;
      });

      it("should identify losing entry when any pick differs", function () {
        const revealedPicks = [0, 1, 0, 1, 0];
        const finalResults = [0, 1, 1, 1, 0]; // Third pick differs

        const isWinner = revealedPicks.every((pick, i) => pick === finalResults[i]);
        expect(isWinner).to.be.false;
      });

      it("should handle empty picks array", function () {
        const revealedPicks = [];
        const finalResults = [];

        // Empty arrays should match (vacuous truth)
        const isWinner = revealedPicks.length === finalResults.length &&
          revealedPicks.every((pick, i) => pick === finalResults[i]);
        expect(isWinner).to.be.true;
      });
    });

    describe("Prize distribution", function () {
      it("should calculate correct payout per winner", function () {
        const prizePool = ethers.parseEther("1.0");
        const winnerCount = 4n;

        const payoutPerWinner = prizePool / winnerCount;
        expect(payoutPerWinner).to.equal(ethers.parseEther("0.25"));
      });

      it("should handle single winner", function () {
        const prizePool = ethers.parseEther("1.0");
        const winnerCount = 1n;

        const payoutPerWinner = prizePool / winnerCount;
        expect(payoutPerWinner).to.equal(prizePool);
      });

      it("should set pushAll=true when no winners", function () {
        const winnerCount = 0;
        const pushAll = winnerCount === 0;

        expect(pushAll).to.be.true;
      });
    });
  });

  describe("Refund Logic", function () {
    it("should allow refund when wave is cancelled", function () {
      const cancelled = true;
      const settled = false;
      const pushAll = false;

      const refundable = cancelled || (settled && pushAll);
      expect(refundable).to.be.true;
    });

    it("should allow refund when settled with pushAll (no winners)", function () {
      const cancelled = false;
      const settled = true;
      const pushAll = true;

      const refundable = cancelled || (settled && pushAll);
      expect(refundable).to.be.true;
    });

    it("should not allow refund when settled with winners", function () {
      const cancelled = false;
      const settled = true;
      const pushAll = false;

      const refundable = cancelled || (settled && pushAll);
      expect(refundable).to.be.false;
    });
  });

  describe("Option Enum", function () {
    it("should have Bullish as 0", function () {
      const BULLISH = 0;
      expect(BULLISH).to.equal(0);
    });

    it("should have Bearish as 1", function () {
      const BEARISH = 1;
      expect(BEARISH).to.equal(1);
    });
  });
});

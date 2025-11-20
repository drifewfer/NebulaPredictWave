const hre = require("hardhat");

async function main() {
  const contractAddress = "0x3E569f9F4419cD1ebEb7Ac98B501e6CC256B7F8D";

  console.log("Seeding additional prediction waves...");
  console.log("Contract address:", contractAddress);

  const NebulaPredictWave = await hre.ethers.getContractAt("NebulaPredictWave", contractAddress);

  // Get current week number
  const now = new Date();
  const firstDayOfYear = new Date(now.getFullYear(), 0, 1);
  const pastDays = (now - firstDayOfYear) / 86400000;
  const weekNumber = Math.ceil((pastDays + firstDayOfYear.getDay() + 1) / 7);

  const waves = [
    {
      waveId: `bnb-week-${weekNumber}`,
      entryFee: hre.ethers.parseEther("0.001"),
      duration: 7 * 24 * 60 * 60, // 7 days
      labels: ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5"]
    },
    {
      waveId: `xrp-week-${weekNumber}`,
      entryFee: hre.ethers.parseEther("0.001"),
      duration: 7 * 24 * 60 * 60, // 7 days
      labels: ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5"]
    },
    {
      waveId: `doge-week-${weekNumber}`,
      entryFee: hre.ethers.parseEther("0.001"),
      duration: 7 * 24 * 60 * 60, // 7 days
      labels: ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5"]
    }
  ];

  for (const wave of waves) {
    try {
      console.log(`\nCreating wave: ${wave.waveId}`);
      const tx = await NebulaPredictWave.createReplicaWave(
        wave.waveId,
        wave.entryFee,
        wave.duration,
        wave.labels
      );

      console.log(`Transaction hash: ${tx.hash}`);
      await tx.wait();
      console.log(`✓ Wave ${wave.waveId} created successfully`);
    } catch (error) {
      console.error(`✗ Failed to create wave ${wave.waveId}:`, error.message);
    }
  }

  console.log("\n=== Seed Complete ===");
  console.log("Total waves created: BTC, ETH, SOL, BNB, XRP, DOGE");
  console.log("Check your frontend at http://localhost:8081 to see all 6 waves!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

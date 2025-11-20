const hre = require("hardhat");

async function main() {
  const contractAddress = "0x3E569f9F4419cD1ebEb7Ac98B501e6CC256B7F8D";
  const waveId = "btc-week-48";

  console.log("Testing getReplicaWave...");
  console.log("Contract address:", contractAddress);
  console.log("Wave ID:", waveId);

  const NebulaPredictWave = await hre.ethers.getContractAt("NebulaPredictWave", contractAddress);

  try {
    const result = await NebulaPredictWave.getReplicaWave(waveId);
    console.log("\n✓ getReplicaWave succeeded!");
    console.log("Result:", result);
    console.log("\nDestructured:");
    console.log("  Creator:", result[0]);
    console.log("  Entry Fee:", result[1].toString());
    console.log("  Lock Time:", result[2].toString());
    console.log("  Prize Pool:", result[3].toString());
    console.log("  Cancelled:", result[4]);
    console.log("  Settled:", result[5]);
    console.log("  Reveal Pending:", result[6]);
    console.log("  Exposures Ready:", result[7]);
    console.log("  Push All:", result[8]);
    console.log("  Winner Count:", result[9].toString());
  } catch (error) {
    console.error("\n✗ getReplicaWave failed!");
    console.error("Error:", error.message);
    if (error.data) {
      console.error("Error data:", error.data);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

const hre = require("hardhat");

async function main() {
  const contractAddress = "0x0f7154d53BE81a6C414dbe6D517607b366890505";

  console.log("Listing all waves...");
  console.log("Contract address:", contractAddress);

  const NebulaPredictWave = await hre.ethers.getContractAt("NebulaPredictWave", contractAddress);

  try {
    const waveIds = await NebulaPredictWave.listReplicaWaves();
    console.log("\n✓ listReplicaWaves succeeded!");
    console.log("Total waves:", waveIds.length);
    console.log("Wave IDs:", waveIds);
  } catch (error) {
    console.error("\n✗ listReplicaWaves failed!");
    console.error("Error:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

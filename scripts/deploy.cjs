const hre = require("hardhat");

async function main() {
  console.log("Deploying NebulaPredictWave contract to Sepolia...");

  const NebulaPredictWave = await hre.ethers.getContractFactory("NebulaPredictWave");
  const contract = await NebulaPredictWave.deploy();

  await contract.waitForDeployment();
  const address = await contract.getAddress();

  console.log("NebulaPredictWave deployed to:", address);
  console.log("\nUpdate CONTRACT_ADDRESS in frontend/src/constants/contracts.ts with:");
  console.log(`export const CONTRACT_ADDRESS = "${address}";`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

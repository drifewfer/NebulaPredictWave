const { ethers } = require("ethers");

async function main() {
  const contractAddress = "0x3E569f9F4419cD1ebEb7Ac98B501e6CC256B7F8D";
  const waveId = "btc-week-48";
  const rpcUrl = "https://ethereum-sepolia-rpc.publicnode.com";

  const provider = new ethers.JsonRpcProvider(rpcUrl);

  // Get the ABI from the compiled artifact
  const artifact = require("../artifacts/contracts/NebulaPredictWave.sol/NebulaPredictWave.json");
  const abi = artifact.abi;

  const contract = new ethers.Contract(contractAddress, abi, provider);

  console.log("Testing getReplicaWave with direct ethers call...");
  console.log("Contract:", contractAddress);
  console.log("Wave ID:", waveId);

  try {
    const result = await contract.getReplicaWave(waveId);
    console.log("\n✓ Success!");
    console.log("Result:", result);
  } catch (error) {
    console.log("\n✗ Failed!");
    console.log("Error:", error.message);
    if (error.data) {
      console.log("Data:", error.data);
    }
  }
}

main().catch(console.error);

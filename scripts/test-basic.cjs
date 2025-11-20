const { ethers } = require("ethers");

async function main() {
  const contractAddress = "0x3E569f9F4419cD1ebEb7Ac98B501e6CC256B7F8D";
  const rpcUrl = "https://ethereum-sepolia-rpc.publicnode.com";

  const provider = new ethers.JsonRpcProvider(rpcUrl);

  // Minimal ABI just for listReplicaWaves
  const abi = [
    "function listReplicaWaves() external view returns (string[] memory)"
  ];

  const contract = new ethers.Contract(contractAddress, abi, provider);

  console.log("Testing basic contract call...");
  console.log("Contract:", contractAddress);
  console.log("RPC:", rpcUrl);

  try {
    const result = await contract.listReplicaWaves();
    console.log("\n✓ Success!");
    console.log("Wave count:", result.length);
    console.log("Waves:", result);
  } catch (error) {
    console.log("\n✗ Failed!");
    console.log("Error:", error.message);
    if (error.data) {
      console.log("Data:", error.data);
    }
  }
}

main().catch(console.error);

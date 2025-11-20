const hre = require("hardhat");

async function main() {
  const contractAddress = "0x0f7154d53BE81a6C414dbe6D517607b366890505";

  const provider = new hre.ethers.JsonRpcProvider("https://ethereum-sepolia-rpc.publicnode.com");
  const code = await provider.getCode(contractAddress);

  console.log("Contract address:", contractAddress);
  console.log("Code length:", code.length);
  console.log("Has code:", code !== "0x");

  if (code === "0x") {
    console.log("\n⚠️  No contract found at this address!");
  } else {
    console.log("\n✓ Contract exists at this address");
    console.log("Code preview:", code.substring(0, 100) + "...");
  }
}

main().catch(console.error);

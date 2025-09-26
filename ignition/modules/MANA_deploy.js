async function main() {
    const [deployer] = await ethers.getSigners();
    console.log("Deploying contracts with the account:", deployer.address);
    console.log("Account balance:", (await deployer.provider.getBalance(deployer.address)).toString());
  // (trusted accounts)
  const defaultOperators = ["0xbcDc0883787BA970d450917724CeB73059720265"]; 
  const defaultPartitions = [];
  const MANA_token = await ethers.getContractFactory("MANA");
  const contract = await MANA_token.deploy(defaultOperators,defaultPartitions);
  
  console.log("MANA Governance Token deployed to:", await contract.getAddress());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

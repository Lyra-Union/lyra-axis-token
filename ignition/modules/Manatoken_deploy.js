async function main() {
    const [deployer] = await ethers.getSigners();
  
    console.log("Deploying contracts with the account:", deployer.address);
    console.log("Account balance:", (await deployer.provider.getBalance(deployer.address)).toString());
  
    const manaToken = await ethers.getContractFactory("ManaToken");
    const contract = await manaToken.deploy(1000,"0x850dfE26E2Df93ef715d785291beA107c26C4cc4"); // Initially 1000 tokens
  
    console.log("Contract deployed to:", await contract.getAddress());
  }
  
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
  
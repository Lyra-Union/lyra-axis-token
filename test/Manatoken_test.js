const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ManaToken (ERC-20) and MANA (ERC-1400) Governance Integration", function () {
  let ManaToken, manaToken;
  let MANA, manaGovernanceToken;
  let owner, addr1, addr2;

  beforeEach(async function () {
    ManaToken = await ethers.getContractFactory("ManaToken");
    MANA = await ethers.getContractFactory("MANA");
    [owner, addr1, addr2] = await ethers.getSigners();

    // Deploy the MANA (ERC-1400) contract
    const defaultPartitions = [ethers.encodeBytes32String("partition1")];
    manaGovernanceToken = await MANA.deploy([owner.address], defaultPartitions);

    // Deploy the ManaToken (ERC-20) contract with initial supply and reference to MANA contract
    manaToken = await ManaToken.deploy(10000, manaGovernanceToken.address);

    await manaToken.mint(owner.address, 5000);
  });

  describe("ERC-20 ManaToken", function () {
    it("should mint tokens to the owner's address", async function () {
      const ownerBalance = await manaToken.balanceOf(owner.address);
      expect(ownerBalance).to.equal(5000);
    });

    it("should allow token transfers", async function () {
      await manaToken.transfer(addr1.address, 1000);
      const addr1Balance = await manaToken.balanceOf(addr1.address);
      expect(addr1Balance).to.equal(1000);
    });

    it("should allow the owner to burn tokens", async function () {
      await manaToken.burn(500);
      const ownerBalance = await manaToken.balanceOf(owner.address);
      expect(ownerBalance).to.equal(4500);
    });

    it("should not allow non-owners to burn tokens", async function () {
      await expect(manaToken.connect(addr1).burn(500)).to.be.revertedWith("ERC20: burn amount exceeds balance");
    });
  });

  describe("Contribution to Cooperative and Conversion to MANA", function () {
    it("should allow a user to contribute mana and convert it to MANA (ERC-1400)", async function () {
      // Transfer some mana to addr1
      await manaToken.transfer(addr1.address, 1000);

      // Contribute mana to cooperative and convert it to MANA (ERC-1400)
      await expect(manaToken.connect(addr1).contributeToCooperative(500))
        .to.emit(manaToken, "Transfer")
        .withArgs(addr1.address, ethers.constants.AddressZero, 500); // Burning Mana

      // Check MANA (ERC-1400) balance of addr1
      const partition = ethers.encodeBytes32String("partition1");
      const manaBalanceInGovernance = await manaGovernanceToken.balanceOfByPartition(addr1.address, partition);
      expect(manaBalanceInGovernance).to.equal(500);
    });

    it("should not allow contribution of more mana than balance", async function () {
      await expect(manaToken.connect(addr1).contributeToCooperative(2000)).to.be.revertedWith("ERC20: burn amount exceeds balance");
    });
  });

  describe("Governance and Voting", function () {
    beforeEach(async function () {
      // Transfer some mana and convert it to MANA for addr1
      await manaToken.transfer(addr1.address, 1000);
      await manaToken.connect(addr1).contributeToCooperative(500);
    });

    it("should allow the owner to allocate governance votes", async function () {
      const partition = ethers.encodeBytes32String("partition1");
      await expect(manaGovernanceToken.allocateGovernanceVotes(addr1.address, 300, partition))
        .to.emit(manaGovernanceToken, "GovernanceVoteAllocated")
        .withArgs(addr1.address, 300);
    });

    it("should not allow non-owners to allocate governance votes", async function () {
      const partition = ethers.encodeBytes32String("partition1");
      await expect(manaGovernanceToken.connect(addr1).allocateGovernanceVotes(addr1.address, 300, partition)).to.be.revertedWith("Ownable: caller is not the owner");
    });

    it("should allow a user to vote for a governance proposal", async function () {
      const partition = ethers.encodeBytes32String("partition1");

      // Owner allocates votes to addr1
      await manaGovernanceToken.allocateGovernanceVotes(addr1.address, 300, partition);

      // Addr1 votes on proposal 1
      await manaGovernanceToken.connect(addr1).voteForGovernance(1, 200);
      const votes = await manaGovernanceToken.viewGovernanceVotes(1, addr1.address);
      expect(votes).to.equal(200);
    });

    it("should revert if a user tries to vote with more votes than allocated", async function () {
      const partition = ethers.encodeBytes32String("partition1");

      // Owner allocates votes to addr1
      await manaGovernanceToken.allocateGovernanceVotes(addr1.address, 300, partition);

      // Addr1 tries to vote with more votes than allocated
      await expect(manaGovernanceToken.connect(addr1).voteForGovernance(1, 400)).to.be.revertedWith("Not enough governance votes");
    });
  });
});

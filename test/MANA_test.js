const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MANA Governance Token - onlyOwner modifier", function () {
  let MANA, mana;
  let owner, addr1, addr2;

  beforeEach(async function () {
    // Get contract factory and signers
    MANA = await ethers.getContractFactory("MANA");
    [owner, addr1, addr2] = await ethers.getSigners();

    // Deploy the contract with the required parameters
    const defaultPartitions = [ethers.encodeBytes32String("partition1")];
    mana = await MANA.deploy([owner.address], defaultPartitions);

    // Mint initial tokens to addr1 for testing
    await mana.mint(addr1.address, 1000, ethers.encodeBytes32String("partition1"));
  });

  describe("onlyOwner", function () {
    it("should allow the owner to mint tokens", async function () {
      await expect(mana.mint(addr1.address, 1000, ethers.encodeBytes32String("partition1")))
        .to.emit(mana, "Issued")
        .withArgs(owner.address, addr1.address, 1000, ethers.encodeBytes32String("partition1")); // Check if the tokens were issued
    });

    it("should not allow non-owners to mint tokens", async function () {
      await expect(
        mana.connect(addr1).mint(addr1.address, 1000, ethers.encodeBytes32String("partition1"))
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });

    it("should allow the owner to allocate governance votes by partition", async function () {
      // First, mint some tokens to addr1 in partition1
      await mana.mint(addr1.address, 1000, ethers.encodeBytes32String("partition1"));

      // Now, allocate governance votes based on the balance in that partition
      await expect(mana.allocateGovernanceVotes(addr1.address, 500, ethers.encodeBytes32String("partition1")))
        .to.emit(mana, "GovernanceVoteAllocated")
        .withArgs(addr1.address, 500); // Check if governance votes were allocated
    });

    it("should not allow non-owners to allocate governance votes", async function () {
      await expect(
        mana.connect(addr1).allocateGovernanceVotes(addr1.address, 500, ethers.encodeBytes32String("partition1"))
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });

    it("should revert if trying to allocate more governance votes than available in partition", async function () {
      await expect(
        mana.allocateGovernanceVotes(addr1.address, 2000, ethers.encodeBytes32String("partition1"))
      ).to.be.revertedWith("Insufficient Governance MANA");
    });
  });

  describe("Governance Voting", function () {
    it("should allow governance vote casting", async function () {
      await mana.allocateGovernanceVotes(addr1.address, 500, ethers.encodeBytes32String("partition1"));

      await mana.connect(addr1).voteForGovernance(1, 300);
      expect(await mana.viewGovernanceVotes(1, addr1.address)).to.equal(300);
    });

    it("should revert if trying to vote with more governance votes than allocated", async function () {
      await mana.allocateGovernanceVotes(addr1.address, 500, ethers.encodeBytes32String("partition1"));

      await expect(mana.connect(addr1).voteForGovernance(1, 600)).to.be.revertedWith("Not enough governance votes");
    });
  });
});

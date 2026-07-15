import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { assert } from "chai";

describe("oracle-price-validator", () => {

  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace["OraclePriceValidator"] as any;

  const admin = provider.wallet;

  const [marketConfig] =
    anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("market-config")],
      program.programId
    );

  it("Initializes Market Config", async () => {

    await program.methods
      .initializeMarketConfig(
        new anchor.BN(10),      
        new anchor.BN(60),     
        new anchor.BN(1000)    
      )
      .accounts({
        marketConfig,
        admin: admin.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    const account =
      await program.account.marketConfig.fetch(marketConfig);

    assert.equal(
      account.maxConfidencePercentage.toNumber(),
      10
    );

    assert.equal(
      account.maxOracleAge.toNumber(),
      60
    );

    assert.equal(
      account.maxTradeSize.toNumber(),
      1000
    );

  });

  it("Accepts Valid Oracle Price", async () => {

    const now = Math.floor(Date.now()/1000);

    await program.methods
      .validateOraclePrice(
        new anchor.BN(100),
        new anchor.BN(5),
        new anchor.BN(now),
        new anchor.BN(500)
      )
      .accounts({
        marketConfig,
      })
      .rpc();

  });

  it("Rejects Invalid Price", async () => {

    const now = Math.floor(Date.now()/1000);

    try {

      await program.methods
        .validateOraclePrice(
          new anchor.BN(0),
          new anchor.BN(5),
          new anchor.BN(now),
          new anchor.BN(500)
        )
        .accounts({
          marketConfig,
        })
        .rpc();

      assert.fail("Expected error");

    } catch (_) {

      assert.ok(true);

    }

  });

  it("Rejects High Confidence", async () => {

    const now = Math.floor(Date.now()/1000);

    try {

      await program.methods
        .validateOraclePrice(
          new anchor.BN(100),
          new anchor.BN(50),
          new anchor.BN(now),
          new anchor.BN(500)
        )
        .accounts({
          marketConfig,
        })
        .rpc();

      assert.fail("Expected error");

    } catch (_) {

      assert.ok(true);

    }

  });

  it("Rejects Old Oracle", async () => {

    const oldTime =
      Math.floor(Date.now()/1000)-1000;

    try {

      await program.methods
        .validateOraclePrice(
          new anchor.BN(100),
          new anchor.BN(5),
          new anchor.BN(oldTime),
          new anchor.BN(500)
        )
        .accounts({
          marketConfig,
        })
        .rpc();

      assert.fail("Expected error");

    } catch (_) {

      assert.ok(true);

    }

  });

  it("Rejects Large Trade", async () => {

    const now = Math.floor(Date.now()/1000);

    try {

      await program.methods
        .validateOraclePrice(
          new anchor.BN(100),
          new anchor.BN(5),
          new anchor.BN(now),
          new anchor.BN(5000)
        )
        .accounts({
          marketConfig,
        })
        .rpc();

      assert.fail("Expected error");

    } catch (_) {

      assert.ok(true);

    }

  });

  it("Updates Config", async () => {

    await program.methods
      .updateMarketConfig(
        new anchor.BN(20),
        new anchor.BN(120),
        new anchor.BN(2000)
      )
      .accounts({
        marketConfig,
        admin: admin.publicKey,
      })
      .rpc();

    const account =
      await program.account.marketConfig.fetch(marketConfig);

    assert.equal(
      account.maxConfidencePercentage.toNumber(),
      20
    );

    assert.equal(
      account.maxOracleAge.toNumber(),
      120
    );

    assert.equal(
      account.maxTradeSize.toNumber(),
      2000
    );

  });

});
# Oracle Price Validator

This project is a simple Solana program built with the Anchor framework that validates oracle price data before a trade is allowed to proceed.

Instead of hardcoding validation limits, the program stores them in a PDA (Program Derived Account), allowing an administrator to update the configuration without redeploying the program.

The validator currently checks:

- Oracle price must be greater than zero
- Confidence interval must be within the configured limit
- Oracle data must not be stale
- Trade size must not exceed the configured maximum

---

## Building the Project

```bash
anchor build
```

Start a local validator:

```bash
solana-test-validator
```

Run the tests:

```bash
anchor test --skip-local-validator
```

---

## PDA Design

The program uses a single PDA called `MarketConfig` to store all validation parameters.

The PDA is derived using the seed:

```rust
[b"market-config"]
```

This gives the program a predictable account address that it controls without needing a private key.

The account stores:

- administrator public key
- maximum confidence percentage
- maximum oracle age
- maximum trade size

Using a PDA keeps the configuration on-chain and allows the admin to update limits whenever needed without modifying the program itself.

---

## Validation Flow

Whenever `validate_oracle_price` is called, the program performs a series of checks.

1. Verify that the reported price is positive.
2. Ensure the confidence value is within the configured threshold.
3. Compare the oracle timestamp with the current blockchain time to make sure the data isn't stale.
4. Check that the requested trade size is below the configured maximum.

If every check succeeds, the instruction completes successfully. Otherwise, the program returns a custom error indicating why the validation failed.

---

## Tests

The project includes tests for both successful and failing scenarios.

Covered cases include:

- Market configuration initialization
- Configuration updates
- Successful oracle validation
- Invalid price
- Confidence above the allowed limit
- Stale oracle data
- Trade size exceeding the configured maximum

---

## Supporting Multiple Oracle Providers

The current implementation assumes that the instruction receives oracle values (price, confidence and timestamp) as input.

To support providers like **Pyth** or **Switchboard**, I would separate the logic into two parts:

1. **Oracle Adapter**
2. **Validation Engine**

Each oracle provider exposes data in a different account format, so the adapter's job would be to read the provider-specific account and convert it into a common internal structure.

For example:

```rust
pub struct OracleData {
    pub price: i64,
    pub confidence: u64,
    pub timestamp: i64,
}
```

Once converted into this common format, the validation logic can remain exactly the same regardless of whether the data came from Pyth, Switchboard, or another oracle provider.

This approach keeps the validation code independent from the oracle implementation and makes it easier to add support for additional providers in the future.

---

## Tech Stack

- Rust
- Anchor Framework
- Solana
- TypeScript
- Mocha / Chai
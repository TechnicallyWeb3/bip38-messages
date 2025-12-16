# Quick Start Guide

Get started with BIP38 Messages in 5 minutes.

## 1. Install

```bash
npm install
npm run build
```

## 2. Set Up Your Environment

Create a `.env` file:

```bash
PRIVATE_KEY=6PnYOUR_ENCRYPTED_KEY_HERE
PASSPHRASE=your-passphrase-here
```

## 3. Load Your Wallet

```bash
npm run wallet:load -- --env-vars PRIVATE_KEY,PASSPHRASE
```

**Output:**
```
✅ Wallet loaded successfully!
📍 Address: bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh
```

## 4. Create a Transaction

```bash
npm run wallet:transact -- \
  --to bc1qRECIPIENT_ADDRESS \
  --amount 0.0001 \
  --message "Hello Bitcoin" \
  --env-vars PRIVATE_KEY,PASSPHRASE
```

## 5. Broadcast

Copy the transaction hex and broadcast it:

**Option A - Web:**
1. Go to https://mempool.space/tx/push
2. Paste the hex
3. Click "Broadcast"

**Option B - CLI:**
```bash
bitcoin-cli sendrawtransaction <HEX>
```

**Note:** UTXOs are automatically fetched! No need to provide them manually anymore.

---

## Common Commands

### Load wallet (CLI args)
```bash
npm run wallet:load -- --private-key 6PnXXX... --passphrase "secret"
```

### Load wallet (env vars)
```bash
npm run wallet:load -- --env-vars PRIVATE_KEY,PASSPHRASE
```

### Send BTC with message
```bash
npm run wallet:transact -- --to bc1q... --amount 0.0001 --message "Hi" --env-vars PRIVATE_KEY,PASSPHRASE
```

### Message only (no BTC)
```bash
npm run wallet:transact -- --to bc1q... --message "Timestamp" --env-vars PRIVATE_KEY,PASSPHRASE
```

### Replace a pending transaction (fee bump)
```bash
npm run wallet:transact -- --to bc1q... --amount 0.0001 --message "Updated" --replace-tx --env-vars PRIVATE_KEY,PASSPHRASE
```

### Get help
```bash
npm run wallet:load -- --help
npm run wallet:transact -- --help
```

---

## Ballet Card Users

If you have a Ballet Real Bitcoin card:

1. **Scratch off** the private key panel (starts with `6P`)
2. **Scratch off** the passphrase panel (format: `XXXX-XXXX-XXXX-XXXX-XXXX-XXXX`)
3. **Load wallet:**

```bash
npm run wallet:load -- \
  --private-key 6PnYOUR_KEY \
  --passphrase "YOUR-PASS-PHRASE"
```

4. **Verify** the displayed address matches your card

---

## Testing on Testnet

Always test first on testnet!

```bash
# Get testnet coins from faucet
# https://testnet-faucet.mempool.co/

# Load wallet (testnet)
npm run wallet:load -- \
  --private-key 6PnXXX... \
  --passphrase "secret" \
  --network testnet

# Create transaction (testnet)
npm run wallet:transact -- \
  --to tb1q... \
  --amount 0.001 \
  --network testnet \
  --env-vars PRIVATE_KEY,PASSPHRASE
```

---

## Automatic Features

### UTXOs Are Auto-Fetched! 🎉

The tool automatically fetches UTXOs from the blockchain. Just run:

```bash
npm run wallet:transact -- \
  --to bc1q... \
  --amount 0.0001 \
  --env-vars PRIVATE_KEY,PASSPHRASE
```

The tool will:
- ✅ Query mempool API for your UTXOs
- ✅ Show your balance
- ✅ Select optimal UTXOs
- ✅ Create the transaction

**Manual UTXOs (Optional):**
You can still provide specific UTXOs if needed:
```bash
npm run wallet:transact -- \
  --to bc1q... \
  --amount 0.0001 \
  --utxos '[{"txid":"abc...","vout":0,"value":100000}]'
```

---

## Need More Help?

- Full documentation: `README.md`
- Detailed usage: `USAGE.md`
- Command help: `npm run wallet:load -- --help`


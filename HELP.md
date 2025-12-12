# BIP38 Messages - Help & Reference

Complete reference guide for all commands and features.

## Commands Overview

| Command | Purpose | Key Options |
|---------|---------|-------------|
| `wallet:load` | Load and display wallet address | `--private-key`, `--passphrase`, `--env-vars` |
| `wallet:transact` | Create signed transaction | `--to`, `--amount`, `--message` |

---

## wallet:load

### Description
Decrypts a BIP38 encrypted private key and displays the Bitcoin address.

### Synopsis
```bash
npm run wallet:load -- [OPTIONS]
```

### Options

#### `-k, --private-key <key>`
- **Type:** String
- **Required:** Yes (unless `--env-vars` is used)
- **Description:** BIP38 encrypted private key starting with `6P`
- **Example:** `--private-key 6PnU5voARjBBykwSddwCdcn6Euqrp2SgkSvEhRTZA7h4zH4WCHHjBshDzr`

#### `-p, --passphrase <passphrase>`
- **Type:** String
- **Required:** No (required for encrypted keys)
- **Description:** Passphrase to decrypt the BIP38 key
- **Example:** `--passphrase "my-secret-passphrase"`

#### `-e, --env-vars <vars>`
- **Type:** String (comma-separated)
- **Required:** Yes (unless `--private-key` is used)
- **Description:** Environment variable names for key and passphrase (max 2)
- **Format:** `VAR1` or `VAR1,VAR2`
- **Example:** `--env-vars PRIVATE_KEY,PASSPHRASE`

#### `-n, --network <network>`
- **Type:** String
- **Required:** No
- **Default:** `mainnet`
- **Values:** `mainnet`, `testnet`
- **Description:** Bitcoin network to use
- **Example:** `--network testnet`

#### `-h, --help`
- **Type:** Flag
- **Description:** Display help information

### Examples

**Example 1: Load with CLI arguments**
```bash
npm run wallet:load -- \
  --private-key 6PnU5voARjBBykwSddwCdcn6Euqrp2SgkSvEhRTZA7h4zH4WCHHjBshDzr \
  --passphrase "062T-5VBN-CDXM-HA99-2ZNT-2Z89"
```

**Example 2: Load from environment**
```bash
npm run wallet:load -- --env-vars PRIVATE_KEY,PASSPHRASE
```

**Example 3: Mix environment and CLI**
```bash
npm run wallet:load -- --env-vars PRIVATE_KEY --passphrase "override-pass"
```

**Example 4: Testnet wallet**
```bash
npm run wallet:load -- \
  --private-key 6PnXXX... \
  --passphrase "secret" \
  --network testnet
```

### Output

```
🔓 Loading wallet...

✅ Wallet loaded successfully!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📍 Address:      bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh
🔑 Public Key:   02a1b2c3d4e5f6...
🌐 Network:      mainnet
💳 Type:         P2WPKH (Native SegWit)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

💡 Tip: Your wallet is now loaded and ready for transactions
    Use wallet:transact to create and sign transactions
```

### Exit Codes
- `0` - Success
- `1` - Error (invalid key, missing passphrase, etc.)

---

## wallet:transact

### Description
Creates and signs a Bitcoin transaction with optional OP_RETURN message.

### Synopsis
```bash
npm run wallet:transact -- [OPTIONS]
```

### Options

#### `-t, --to <address>` ⚠️ REQUIRED
- **Type:** String
- **Required:** Yes
- **Description:** Recipient Bitcoin address
- **Format:** `bc1q...` (mainnet) or `tb1q...` (testnet)
- **Example:** `--to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh`

#### `-a, --amount <amount>`
- **Type:** Number
- **Required:** No
- **Default:** `0`
- **Description:** Amount to send in BTC
- **Example:** `--amount 0.0001`

#### `-m, --message <message>`
- **Type:** String
- **Required:** No
- **Max Length:** 80 bytes
- **Description:** Message to embed using OP_RETURN
- **Example:** `--message "Hello Bitcoin"`

#### `-k, --private-key <key>`
- **Type:** String
- **Required:** No (if `--env-vars` or `PRIVATE_KEY` env var is set)
- **Description:** BIP38 encrypted private key
- **Example:** `--private-key 6PnXXX...`

#### `-p, --passphrase <passphrase>`
- **Type:** String
- **Required:** No
- **Description:** Passphrase to decrypt the BIP38 key
- **Example:** `--passphrase "secret"`

#### `-e, --env-vars <vars>`
- **Type:** String (comma-separated)
- **Required:** No
- **Description:** Environment variable names (max 2)
- **Example:** `--env-vars PRIVATE_KEY,PASSPHRASE`

#### `-n, --network <network>`
- **Type:** String
- **Required:** No
- **Default:** `mainnet`
- **Values:** `mainnet`, `testnet`
- **Description:** Bitcoin network
- **Example:** `--network testnet`

#### `--utxos <json>`
- **Type:** JSON String
- **Required:** No (but needed for valid transactions)
- **Description:** Array of UTXOs to spend
- **Format:** `[{"txid":"...","vout":0,"value":100000}]`
- **Example:** See UTXO Format section below

#### `-h, --help`
- **Type:** Flag
- **Description:** Display help information

### UTXO Format

UTXOs must be provided as a JSON array:

```json
[
  {
    "txid": "f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16",
    "vout": 0,
    "value": 5000000
  }
]
```

**Fields:**
- `txid` - Transaction ID (64-character hex string)
- `vout` - Output index (integer, usually 0 or 1)
- `value` - Amount in satoshis (integer, 100000000 satoshis = 1 BTC)

### Examples

**Example 1: Send BTC with message**
```bash
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --amount 0.0001 \
  --message "Payment for services" \
  --env-vars PRIVATE_KEY,PASSPHRASE
```

**Example 2: Message-only transaction**
```bash
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --message "Proof of existence: abc123..." \
  --private-key 6PnXXX... \
  --passphrase "secret"
```

**Example 3: With UTXOs**
```bash
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --amount 0.0001 \
  --message "Test" \
  --env-vars PRIVATE_KEY,PASSPHRASE \
  --utxos '[{"txid":"f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16","vout":0,"value":5000000}]'
```

**Example 4: Testnet transaction**
```bash
npm run wallet:transact -- \
  --to tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx \
  --amount 0.001 \
  --network testnet \
  --env-vars PRIVATE_KEY,PASSPHRASE
```

### Output

```
🔐 Preparing transaction...

✅ Wallet loaded
📍 From:        bc1q...
📍 To:          bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh
💰 Amount:      0.0001 BTC
💬 Message:     Payment for services

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ Transaction created and signed!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📄 Signed Transaction Hex:

02000000000101...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️  Next Steps:
   1. Verify the transaction details above
   2. Broadcast using: bitcoin-cli sendrawtransaction <hex>
   3. Or use a service like: https://blockstream.info/tx/push
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### Exit Codes
- `0` - Success
- `1` - Error (invalid address, missing key, etc.)

---

## Environment Variables

### Standard Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `PRIVATE_KEY` | BIP38 encrypted private key | `6PnU5voARjBBykw...` |
| `PASSPHRASE` | Decryption passphrase | `062T-5VBN-CDXM-HA99...` |

### Custom Variables

You can use any variable names with `--env-vars`:

```bash
# .env
MY_WALLET_KEY=6PnXXX...
MY_WALLET_PASS=secret

# Usage
npm run wallet:load -- --env-vars MY_WALLET_KEY,MY_WALLET_PASS
```

### .env File Format

```env
# BIP38 encrypted private key (starts with 6P)
PRIVATE_KEY=6PnU5voARjBBykwSddwCdcn6Euqrp2SgkSvEhRTZA7h4zH4WCHHjBshDzr

# Passphrase for decryption
PASSPHRASE=062T-5VBN-CDXM-HA99-2ZNT-2Z89

# Optional: Custom variables for multiple wallets
WALLET_A_KEY=6PnXXX...
WALLET_A_PASS=secret1

WALLET_B_KEY=6PnYYY...
WALLET_B_PASS=secret2
```

---

## Error Messages

### Common Errors

#### "Passphrase required for encrypted BIP38 keys"
- **Cause:** BIP38 key provided without passphrase
- **Solution:** Add `--passphrase` or include passphrase in `--env-vars`

#### "Invalid private key format"
- **Cause:** Key is not BIP38 or WIF format
- **Solution:** Verify your key starts with `6P` (BIP38) or is valid WIF

#### "Either --private-key or --env-vars must be provided"
- **Cause:** No key source specified
- **Solution:** Provide key via `--private-key` or `--env-vars`

#### "Environment variable X not found"
- **Cause:** Referenced env var doesn't exist
- **Solution:** Check `.env` file or set the variable

#### "Invalid recipient address"
- **Cause:** Malformed Bitcoin address
- **Solution:** Verify address format (bc1q... for mainnet)

#### "Message too long (max 80 bytes)"
- **Cause:** OP_RETURN message exceeds limit
- **Solution:** Shorten your message

#### "No UTXOs provided"
- **Cause:** Transaction needs inputs
- **Solution:** Query your address for UTXOs and provide via `--utxos`

---

## Tips & Best Practices

### Security

1. ✅ **Use environment variables** for sensitive data
2. ✅ **Never commit `.env` files** to version control
3. ✅ **Test on testnet first** before mainnet
4. ✅ **Verify addresses** before sending
5. ✅ **Start with small amounts** for testing

### Workflow

1. **Load wallet** to verify address
2. **Get UTXOs** from block explorer or Bitcoin CLI
3. **Create transaction** with desired parameters
4. **Verify transaction** details in output
5. **Broadcast** using preferred method

### Testing

```bash
# 1. Get testnet coins
# Visit: https://testnet-faucet.mempool.co/

# 2. Load testnet wallet
npm run wallet:load -- \
  --private-key 6PnXXX... \
  --passphrase "secret" \
  --network testnet

# 3. Create test transaction
npm run wallet:transact -- \
  --to tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx \
  --amount 0.001 \
  --message "Test" \
  --network testnet \
  --env-vars PRIVATE_KEY,PASSPHRASE
```

---

## Advanced Usage

### Multiple Wallets

Manage multiple wallets using custom env vars:

```bash
# .env
WALLET_COLD_KEY=6PnXXX...
WALLET_COLD_PASS=secret1

WALLET_HOT_KEY=6PnYYY...
WALLET_HOT_PASS=secret2

# Load cold wallet
npm run wallet:load -- --env-vars WALLET_COLD_KEY,WALLET_COLD_PASS

# Load hot wallet
npm run wallet:load -- --env-vars WALLET_HOT_KEY,WALLET_HOT_PASS
```

### Scripting

Create shell scripts for common operations:

```bash
#!/bin/bash
# load-wallet.sh

export PRIVATE_KEY="6PnXXX..."
export PASSPHRASE="secret"

npm run wallet:load -- --env-vars PRIVATE_KEY,PASSPHRASE
```

### Integration

Use in larger applications:

```typescript
import { decryptBIP38Key, createTransaction } from './lib/wallet.js';

const wallet = decryptBIP38Key(encryptedKey, passphrase);
const txHex = createTransaction(wallet.privateKeyWIF, toAddress, amount, message);
```

---

## Resources

### Documentation
- `README.md` - Project overview and features
- `USAGE.md` - Detailed usage guide
- `QUICKSTART.md` - 5-minute quick start
- `HELP.md` - This file

### External Links
- **BIP38 Spec:** https://github.com/bitcoin/bips/blob/master/bip-0038.mediawiki
- **Bitcoin Docs:** https://developer.bitcoin.org/
- **Block Explorer:** https://blockstream.info/
- **Testnet Faucet:** https://testnet-faucet.mempool.co/

### Support
- Check documentation first
- Review error messages carefully
- Test on testnet before mainnet
- Verify all addresses and amounts

---

## Glossary

**BIP38** - Bitcoin Improvement Proposal 38, defines encrypted private keys

**SegWit** - Segregated Witness, Bitcoin protocol upgrade

**P2WPKH** - Pay to Witness Public Key Hash, native SegWit address type

**OP_RETURN** - Bitcoin script opcode for storing data

**UTXO** - Unspent Transaction Output, Bitcoin you can spend

**WIF** - Wallet Import Format, unencrypted private key format

**Satoshi** - Smallest Bitcoin unit (0.00000001 BTC)

**Testnet** - Bitcoin test network for development

**Mainnet** - Bitcoin production network

**Ballet Card** - Physical cryptocurrency card with BIP38 encryption


# BIP38 Messages - Usage Guide

Complete guide for using the BIP38 wallet utility.

## Table of Contents

1. [Installation](#installation)
2. [Basic Workflows](#basic-workflows)
3. [Command Reference](#command-reference)
4. [Examples](#examples)
5. [Environment Variables](#environment-variables)
6. [Ballet Cards](#ballet-cards)
7. [FAQ](#faq)

## Installation

```bash
# Clone or download the project
cd bip38-messages

# Install dependencies
npm install

# Build the project
npm run build
```

## Basic Workflows

### Workflow 1: Load Wallet with Command-Line Arguments

```bash
npm run wallet:load -- \
  --private-key 6PnXXXXXXXXXXXXXX \
  --passphrase "your-secret-passphrase"
```

### Workflow 2: Load Wallet from Environment Variables

**Step 1:** Create `.env` file:
```env
PRIVATE_KEY=6PnXXXXXXXXXXXXXX
PASSPHRASE=your-secret-passphrase
```

**Step 2:** Load wallet:
```bash
npm run wallet:load -- --env-vars PRIVATE_KEY,PASSPHRASE
```

### Workflow 3: Create Transaction with Message

**Step 1:** Load wallet to verify address:
```bash
npm run wallet:load -- --env-vars PRIVATE_KEY,PASSPHRASE
```

**Step 2:** Create transaction:
```bash
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --amount 0.0001 \
  --message "Hello Bitcoin!" \
  --env-vars PRIVATE_KEY,PASSPHRASE
```

**Step 3:** Broadcast the transaction hex to Bitcoin network

### Workflow 4: Message-Only Transaction (No BTC Transfer)

```bash
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --message "Timestamping this document" \
  --env-vars PRIVATE_KEY,PASSPHRASE
```

Note: Amount defaults to 0, creating a message-only transaction.

## Command Reference

### wallet:load

**Purpose:** Decrypt and load a BIP38 wallet, display the address.

**Syntax:**
```bash
npm run wallet:load -- [OPTIONS]
```

**Options:**

| Flag | Description | Required | Default |
|------|-------------|----------|---------|
| `-k, --private-key <key>` | BIP38 encrypted private key (6P...) | Either this or `--env-vars` | - |
| `-p, --passphrase <pass>` | Passphrase to decrypt | No | - |
| `-e, --env-vars <vars>` | Env var names (comma-separated, max 2) | Either this or `--private-key` | - |
| `-n, --network <network>` | Bitcoin network (`mainnet`/`testnet`) | No | `mainnet` |
| `-h, --help` | Display help | No | - |

**Returns:**
- Bitcoin address (bc1q... format)
- Public key
- Network type
- Address type (P2WPKH)

### wallet:transact

**Purpose:** Create and sign a Bitcoin transaction with optional OP_RETURN message.

**Syntax:**
```bash
npm run wallet:transact -- [OPTIONS]
```

**Options:**

| Flag | Description | Required | Default |
|------|-------------|----------|---------|
| `-t, --to <address>` | Recipient Bitcoin address | No* | - |
| `-a, --amount <amount>` | Amount in BTC | No | `0` |
| `-m, --message <message>` | OP_RETURN message (max 100KB with RPC) | No* | - |
| `-k, --private-key <key>` | BIP38 encrypted private key | No** | - |
| `-p, --passphrase <pass>` | Passphrase to decrypt | No | - |
| `-e, --env-vars <vars>` | Env var names (comma-separated, max 2) | No** | - |
| `-n, --network <network>` | Bitcoin network (`mainnet`/`testnet`) | No | `mainnet` |
| `--utxos <json>` | JSON array of UTXOs | No*** | - |
| `--sign-only` | Sign only, don't broadcast | No | `false` |
| `--disable-rbf` | Disable Replace-By-Fee | No | `false` |
| `--replace-tx` | Allow replacing pending transactions | No | `false` |
| `--rpc-url <url>` | Bitcoin Core RPC URL | No | - |
| `--rpc-user <user>` | Bitcoin Core RPC username | No | - |
| `--rpc-password <pass>` | Bitcoin Core RPC password | No | - |
| `--skip-version-check` | Skip Bitcoin Core version check | No | `false` |
| `-h, --help` | Display help | No | - |

\* Either `--to` or `--message` must be provided  
\*\* Either `--private-key`, `--env-vars`, or `PRIVATE_KEY` environment variable must be set  
\*\*\* UTXOs are automatically fetched if not provided

**Returns:**
- Signed transaction hex
- Transaction details
- Instructions for broadcasting

## Examples

### Example 1: First-Time Setup

```bash
# 1. Create environment file
cat > .env << 'EOF'
PRIVATE_KEY=6PnU5voARjBBykwSddwCdcn6Euqrp2SgkSvEhRTZA7h4zH4WCHHjBshDzr
PASSPHRASE=062T-5VBN-CDXM-HA99-2ZNT-2Z89
EOF

# 2. Load wallet
npm run wallet:load -- --env-vars PRIVATE_KEY,PASSPHRASE

# Output:
# ✅ Wallet loaded successfully!
# 📍 Address: bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh
```

### Example 2: Check Address on Multiple Networks

```bash
# Mainnet address
npm run wallet:load -- --private-key 6PnXXX... --passphrase "secret"

# Testnet address
npm run wallet:load -- --private-key 6PnXXX... --passphrase "secret" --network testnet
```

### Example 3: Create OP_RETURN Message

```bash
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --message "Proof of existence - Document Hash: abc123..." \
  --private-key 6PnXXX... \
  --passphrase "secret"
```

### Example 4: Send BTC with Message

```bash
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --amount 0.00001 \
  --message "Payment for services" \
  --env-vars PRIVATE_KEY,PASSPHRASE
```

### Example 5: Using Custom Environment Variables

```bash
# In your .env file:
MY_WALLET_KEY=6PnXXX...
MY_WALLET_PASS=secret

# Load wallet:
npm run wallet:load -- --env-vars MY_WALLET_KEY,MY_WALLET_PASS
```

### Example 6: Complete Transaction with UTXOs

**Step 1:** Get UTXOs from block explorer
```bash
curl https://mempool.space/api/address/bc1qYOUR_ADDRESS/utxo
```

**Step 2:** Create transaction with UTXOs
```bash
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --amount 0.0001 \
  --message "Test transaction" \
  --env-vars PRIVATE_KEY,PASSPHRASE \
  --utxos '[{"txid":"f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16","vout":0,"value":5000000}]'
```

**Step 3:** Broadcast the transaction
```bash
# Using Bitcoin CLI
bitcoin-cli sendrawtransaction <TRANSACTION_HEX>

# Or using web service
# Visit: https://mempool.space/tx/push
# Paste the transaction hex
```

## Environment Variables

### Standard Variables

The utility recognizes these standard environment variables:

- `PRIVATE_KEY` - Your BIP38 encrypted private key
- `PASSPHRASE` - Your decryption passphrase

### Custom Variables

You can use any environment variable names with the `--env-vars` flag:

```bash
# .env file
WALLET_A_KEY=6PnXXX...
WALLET_A_PASS=secret123

WALLET_B_KEY=6PnYYY...
WALLET_B_PASS=secret456

# Usage
npm run wallet:load -- --env-vars WALLET_A_KEY,WALLET_A_PASS
npm run wallet:load -- --env-vars WALLET_B_KEY,WALLET_B_PASS
```

### Security Best Practices

1. ✅ **DO** use environment variables for sensitive data
2. ✅ **DO** keep your `.env` file out of version control
3. ✅ **DO** use strong passphrases
4. ❌ **DON'T** commit `.env` files
5. ❌ **DON'T** share your private keys or passphrases
6. ❌ **DON'T** use real keys in examples or documentation

## Ballet Cards

### What are Ballet Cards?

Ballet Real Bitcoin cards are physical cryptocurrency cards with:
- BIP38 encrypted private keys
- Tamper-evident security features
- Native SegWit addresses (bc1q...)

### Using Ballet Cards with This Utility

**Step 1: Locate Your Card Information**

1. **Private Key Panel** - Scratch off to reveal encrypted key (starts with `6P`)
2. **Passphrase Panel** - Scratch off to reveal passphrase (format: `XXXX-XXXX-XXXX-XXXX-XXXX-XXXX`)

**Step 2: Load the Wallet**

```bash
npm run wallet:load -- \
  --private-key 6PnU5voARjBBykwSddwCdcn6Euqrp2SgkSvEhRTZA7h4zH4WCHHjBshDzr \
  --passphrase "062T-5VBN-CDXM-HA99-2ZNT-2Z89"
```

**Step 3: Verify Address**

Compare the displayed address with the address printed on your Ballet card.

**Step 4: Create Transactions**

Use the `wallet:transact` command to spend or create messages.

### Ballet Card Formats

Ballet cards use:
- **Key Type:** BIP38 encrypted (starts with `6P`)
- **Address Type:** P2WPKH Native SegWit (`bc1q...`)
- **Network:** Bitcoin mainnet
- **Passphrase Format:** 24 characters, 6 groups of 4, separated by dashes

## FAQ

### Q: What is BIP38?

**A:** BIP38 is a Bitcoin Improvement Proposal that defines a method for encrypting private keys with a passphrase. This adds an extra layer of security - even if someone gets your encrypted key, they still need the passphrase to use it.

### Q: What address type does this tool generate?

**A:** This tool generates **P2WPKH (Native SegWit)** addresses:
- Mainnet: `bc1q...`
- Testnet: `tb1q...`

These are the same address types used by Ballet Real Bitcoin cards.

### Q: Can I use unencrypted private keys?

**A:** Yes, the tool also accepts WIF (Wallet Import Format) private keys. However, BIP38 encrypted keys are more secure.

### Q: How do I broadcast my transaction?

**A:** By default, transactions are automatically broadcast to the network! If you use `--sign-only`, you can manually broadcast using:
1. Bitcoin CLI: `bitcoin-cli sendrawtransaction <hex>`
2. Web services: https://mempool.space/tx/push
3. Other wallet software

### Q: What is OP_RETURN?

**A:** OP_RETURN is a Bitcoin script opcode that allows you to store arbitrary data on the blockchain. With Bitcoin Core v30+, you can store up to 100KB. It creates a provably unspendable output, commonly used for:
- Timestamping documents
- Proof of existence
- Messages
- Metadata

### Q: Why do I need UTXOs?

**A:** UTXOs (Unspent Transaction Outputs) are the inputs for your transaction. They represent the Bitcoin you have available to spend. The tool automatically fetches UTXOs from the blockchain, so you don't need to provide them manually.

### Q: What is RBF and transaction replacement?

**A:** RBF (Replace-By-Fee) allows you to replace a pending transaction with a new one that has a higher fee. By default:
- RBF is enabled on all transactions
- The tool avoids reusing UTXOs from pending transactions
- Multiple transactions can coexist in the mempool

To explicitly replace a pending transaction, use `--replace-tx`. This allows reusing UTXOs from pending transactions but requires a higher fee than the original.

### Q: Can I submit multiple transactions at once?

**A:** Yes! By default, the tool filters out UTXOs that are already spent in pending transactions. This allows you to submit multiple transactions simultaneously, and they will coexist in the mempool using different UTXOs.

### Q: How do I get testnet Bitcoin?

**A:** Visit a Bitcoin testnet faucet:
- https://testnet-faucet.mempool.co/
- https://bitcoinfaucet.uo1.net/

### Q: Can I use this for other cryptocurrencies?

**A:** Currently only Bitcoin (mainnet and testnet) is supported. Future versions may support Bitcoin Cash, Litecoin, and other BIP38-compatible cryptocurrencies.

### Q: Is my private key safe?

**A:** This tool:
- ✅ Runs locally on your machine
- ✅ Doesn't send data to any servers
- ✅ Supports environment variables for security
- ⚠️ Shows private keys in memory during execution

Always review the source code and use at your own risk.

### Q: Can I use this in production?

**A:** This tool is provided as-is for educational and development purposes. For production use:
1. Thoroughly audit the code
2. Test extensively on testnet
3. Start with small amounts
4. Consider additional security measures
5. Understand the risks

### Q: What's the difference between --private-key and --env-vars?

**A:**
- `--private-key`: Directly provide the key as a command-line argument (less secure)
- `--env-vars`: Reference environment variable names (more secure)

Using environment variables is preferred because:
- Command-line arguments may be logged
- Environment variables are hidden from process lists
- .env files can be secured with file permissions

## Support

For issues, questions, or contributions:
1. Check this documentation first
2. Review the README.md
3. Examine the source code in `src/`
4. Test on Bitcoin testnet before mainnet

## Additional Resources

- **BIP38 Specification:** https://github.com/bitcoin/bips/blob/master/bip-0038.mediawiki
- **Bitcoin Dev Docs:** https://developer.bitcoin.org/
- **SegWit Info:** https://bitcoincore.org/en/2016/01/26/segwit-benefits/
- **Ballet Wallet:** https://www.ballet.com/
- **Block Explorers:**
  - Mainnet: https://mempool.space/
  - Testnet: https://mempool.space/testnet/


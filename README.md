# BIP38 Messages - Bitcoin Wallet Utility

A command-line utility for loading BIP38 encrypted wallets and creating Bitcoin transactions with OP_RETURN messages. Designed for use with Ballet Real Bitcoin cards and other SegWit wallets.

## Features

- ✅ **BIP38 Key Decryption** - Decrypt encrypted private keys (6P... format)
- ✅ **SegWit Support** - Native SegWit (P2WPKH) addresses (bc1q... format)
- ✅ **OP_RETURN Messages** - Embed messages in Bitcoin transactions
- ✅ **Automatic UTXO Fetching** - No need to manually provide UTXOs!
- ✅ **Automatic Broadcasting** - Transactions broadcast automatically!
- ✅ **Ballet Card Compatible** - Works with Ballet Real Bitcoin cards
- ✅ **Environment Variables** - Secure key management via .env files
- ✅ **CLI Interface** - Easy-to-use command-line scripts

## Installation

```bash
npm install
npm run build
```

## Quick Start

### 1. Set Up Environment Variables (Optional)

Create a `.env` file:

```env
PRIVATE_KEY=6PnXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
PASSPHRASE=your-secret-passphrase
```

### 2. Load Your Wallet

```bash
# Using command-line arguments
npm run wallet:load -- --private-key 6Pn... --passphrase "your-passphrase"

# Using environment variables
npm run wallet:load -- --env-vars PRIVATE_KEY,PASSPHRASE

# Mix of both (env var for key, CLI for passphrase)
npm run wallet:load -- --env-vars PRIVATE_KEY --passphrase "your-passphrase"
```

### 3. Create and Broadcast a Transaction

**That's it!** Everything is automatic - UTXOs fetched, transaction signed and broadcast! 🎉

```bash
# Send BTC with a message (auto-fetched UTXOs + auto-broadcast!)
npm run wallet:transact -- --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh --amount 0.0001 --message "Hello Bitcoin" --env-vars PRIVATE_KEY,PASSPHRASE

# Message-only transaction (amount defaults to 0)
npm run wallet:transact -- --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh --message "Storage test" --env-vars PRIVATE_KEY,PASSPHRASE

# Sign only (don't broadcast) - for manual review
npm run wallet:transact -- --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh --amount 0.0001 --sign-only --env-vars PRIVATE_KEY,PASSPHRASE
```

The tool will automatically:
- Query the blockchain for your UTXOs
- Show your balance
- Select optimal UTXOs for the transaction
- Create and sign the transaction
- **Broadcast to the network** (unless `--sign-only` is used)
- Display the transaction ID and explorer link

## Commands

### `wallet:load`

Loads a BIP38 encrypted wallet and displays the address.

**Usage:**
```bash
npm run wallet:load -- [options]
```

**Options:**
- `-k, --private-key <key>` - BIP38 encrypted private key (starts with 6P)
- `-p, --passphrase <passphrase>` - Passphrase to decrypt the BIP38 key (optional)
- `-e, --env-vars <vars>` - Environment variable names (comma-separated, up to 2)
- `-n, --network <network>` - Bitcoin network: `mainnet` or `testnet` (default: `mainnet`)
- `-h, --help` - Display help

**Examples:**
```bash
# Load from command-line
npm run wallet:load -- --private-key 6PnXXX... --passphrase "secret"

# Load from environment variables
npm run wallet:load -- --env-vars PRIVATE_KEY,PASSPHRASE

# Load from environment, override passphrase
npm run wallet:load -- --env-vars PRIVATE_KEY --passphrase "different-secret"

# Testnet wallet
npm run wallet:load -- --private-key 6PnXXX... --passphrase "secret" --network testnet
```

**Output:**
```
✅ Wallet loaded successfully!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📍 Address:      bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh
🔑 Public Key:   02a1b2c3d4...
🌐 Network:      mainnet
💳 Type:         P2WPKH (Native SegWit)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### `wallet:transact`

Creates a Bitcoin transaction with optional OP_RETURN message.

**Usage:**
```bash
npm run wallet:transact -- [options]
```

**Options:**
- `-t, --to <address>` - **Required** - Recipient Bitcoin address (bc1q...)
- `-a, --amount <amount>` - Amount to send in BTC (default: `0`)
- `-m, --message <message>` - Message to store using OP_RETURN (max 100KB with Bitcoin Core v30+)
- `-k, --private-key <key>` - BIP38 encrypted private key (starts with 6P)
- `-p, --passphrase <passphrase>` - Passphrase to decrypt the BIP38 key
- `-e, --env-vars <vars>` - Environment variable names (comma-separated, up to 2)
- `-n, --network <network>` - Bitcoin network: `mainnet` or `testnet` (default: `mainnet`)
- `--utxos <utxos>` - JSON string of UTXOs to spend (optional - auto-fetched if not provided)
- `-s, --sign-only` - Only sign transaction without broadcasting (output hex for manual broadcast)
- `--rpc-url <url>` - Bitcoin Core RPC URL (e.g., http://localhost:8332)
- `--rpc-user <user>` - Bitcoin Core RPC username
- `--rpc-password <password>` - Bitcoin Core RPC password
- `--skip-version-check` - Skip Bitcoin Core v30 version check (not recommended for messages > 80 bytes)
- `--disable-rbf` - Disable RBF (Replace-By-Fee). By default, RBF is enabled to allow fee bumping
- `--replace-tx` - Allow replacing pending transactions by reusing their UTXOs (requires RBF)
- `-h, --help` - Display help

**Note:** 
- UTXOs are automatically fetched from the blockchain!
- Transactions are automatically broadcast unless `--sign-only` is used!
- Even with `amount = 0`, the tool sends 546 sats (dust) to the recipient so they see the transaction

**Examples:**
```bash
# Send BTC with message
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --amount 0.0001 \
  --message "This will be stored using OP_RETURN" \
  --env-vars PRIVATE_KEY,PASSPHRASE

# Message-only transaction
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --message "Storage only" \
  --private-key 6PnXXX... \
  --passphrase "secret"

# Send BTC without message
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --amount 0.00005 \
  --env-vars PRIVATE_KEY,PASSPHRASE

# With UTXOs for broadcasting
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --amount 0.0001 \
  --message "Hello" \
  --env-vars PRIVATE_KEY,PASSPHRASE \
  --utxos '[{"txid":"abc123...","vout":0,"value":100000}]'
```

**UTXO Format:**
```json
[
  {
    "txid": "transaction_id_here",
    "vout": 0,
    "value": 100000
  }
]
```

Where:
- `txid` - Transaction ID of the unspent output
- `vout` - Output index (usually 0 or 1)
- `value` - Amount in satoshis (100,000 satoshis = 0.001 BTC)

**Output (with auto-broadcast):**
```
🔐 Preparing transaction...

✅ Wallet loaded
📍 From:        bc1q...
📍 To:          bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh
💰 Amount:      0.0001 BTC
💬 Message:     This will be stored using OP_RETURN

📡 Broadcasting transaction to network...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ Transaction broadcast successfully!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📄 Transaction ID (TXID):
abc123def456...

🔗 View on mempool:
https://mempool.space/tx/abc123def456...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💡 Transaction is now in the mempool
   It will be confirmed in the next block
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**Output (with --sign-only):**
```
🔐 Preparing transaction...

✅ Wallet loaded
📍 From:        bc1q...
📍 To:          bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh
💰 Amount:      0.0001 BTC

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ Transaction created and signed!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📄 Signed Transaction Hex:

0200000001...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💡 Sign-only mode: Transaction not broadcast
   To broadcast manually:
   1. bitcoin-cli sendrawtransaction <hex>
   2. Or visit: https://mempool.space/tx/push
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

## Automatic UTXO Fetching

**Good news!** UTXOs are now automatically fetched from the blockchain when you create a transaction. You don't need to manually provide them anymore!

The tool will:
- ✅ Automatically query mempool API for your address
- ✅ Select optimal UTXOs for your transaction
- ✅ Display your balance before creating the transaction
- ✅ Handle both mainnet and testnet

### Manual UTXO Provision (Optional)

If you want to manually specify which UTXOs to use, you still can:

**Using Bitcoin CLI:**
```bash
bitcoin-cli listunspent 1 9999999 '["bc1qYOUR_ADDRESS_HERE"]'
```

**Using Block Explorers:**
- **mempool** (Mainnet): https://mempool.space/address/YOUR_ADDRESS
- **mempool** (Testnet): https://mempool.space/testnet/address/YOUR_ADDRESS

**Using APIs:**
```bash
# mempool API (Mainnet)
curl https://mempool.space/api/address/bc1qYOUR_ADDRESS/utxo

# mempool API (Testnet)  
curl https://mempool.space/testnet/api/address/YOUR_ADDRESS/utxo
```

## Bitcoin Core RPC Configuration

For messages larger than 80 bytes, you need to use a Bitcoin Core v30+ node. You can configure this via command-line options or environment variables.

### Using Command-Line Options:

```bash
npm run wallet:transact -- \
  --to bc1q... \
  --message "Large message..." \
  --rpc-url http://localhost:8332 \
  --rpc-user myuser \
  --rpc-password mypass
```

### Using Environment Variables:

```env
# Bitcoin Core RPC Configuration
BITCOIN_RPC_URL=http://localhost:8332
BITCOIN_RPC_USER=your_rpc_username
BITCOIN_RPC_PASSWORD=your_rpc_password
```

**Features:**
- ✅ Automatic Bitcoin Core version verification (ensures v30+ for large messages)
- ✅ Direct transaction broadcasting to your own node
- ✅ Support for messages up to 100KB
- ✅ Fallback to mempool API if RPC not configured

**Note:** The tool will automatically verify your Bitcoin Core version when broadcasting messages larger than 80 bytes. Use `--skip-version-check` to bypass this (not recommended).

## Environment Variables

The utility supports loading keys and passphrases from environment variables for security.

### Setting Up `.env`:

```env
# Your BIP38 encrypted private key (starts with 6P)
PRIVATE_KEY=6PnXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX

# Your passphrase for decrypting the BIP38 key
PASSPHRASE=your-secret-passphrase-here

# Optional: Bitcoin Core RPC Configuration (for messages > 80 bytes)
BITCOIN_RPC_URL=http://localhost:8332
BITCOIN_RPC_USER=your_rpc_username
BITCOIN_RPC_PASSWORD=your_rpc_password
```

### Using Environment Variables:

The `--env-vars` flag accepts up to 2 comma-separated variable names:
1. First variable: Private key (required)
2. Second variable: Passphrase (optional)

```bash
# Both from environment
npm run wallet:load -- --env-vars PRIVATE_KEY,PASSPHRASE

# Only private key from environment
npm run wallet:load -- --env-vars PRIVATE_KEY --passphrase "cli-passphrase"

# Custom variable names
npm run wallet:load -- --env-vars MY_KEY,MY_PASS
```

## Ballet Real Bitcoin Cards

This utility is designed to work with **Ballet Real Bitcoin** physical cryptocurrency cards. These cards use:

- **BIP38 Encryption** - Private keys are encrypted with a passphrase
- **SegWit Addresses** - Native SegWit (P2WPKH) format (bc1q...)
- **Physical Security** - Cards have tamper-evident stickers

### How to Use with Ballet Cards:

1. **Find Your Encrypted Key** - Scratch off the passphrase panel and private key panel
2. **Load the Wallet** - The private key starts with `6P...`
3. **Decrypt** - Use the passphrase from the card
4. **Transact** - Create transactions using the loaded wallet

```bash
npm run wallet:load -- --private-key 6Pn... --passphrase "062T-..."
```

## Technical Details

### Address Types

This utility generates **P2WPKH (Pay to Witness Public Key Hash)** addresses:
- Format: `bc1q...` (mainnet) or `tb1q...` (testnet)
- Type: Native SegWit
- Benefits: Lower fees, better privacy, increased security

### OP_RETURN Messages

OP_RETURN is a Bitcoin script opcode used to store data on the blockchain:
- Maximum size: ~80 bytes (legacy), up to ~100KB with Bitcoin Core v30+
- Non-spendable output (data only)
- Use cases: Timestamping, proof of existence, messages, document hashes

**Note:** For messages larger than 80 bytes, you must use a Bitcoin Core v30+ RPC node. The tool will automatically verify the node version when using `--rpc-url`.

### RBF (Replace-By-Fee)

**RBF is enabled by default** in all transactions. This allows you to:
- Replace a transaction with a higher fee if it's stuck in the mempool
- Increase transaction priority without creating a new transaction
- Use fee bumping services to accelerate confirmation

**To disable RBF:**
```bash
npm run wallet:transact -- --to bc1q... --amount 0.0001 --disable-rbf
```

**When to disable RBF:**
- When you want to ensure a transaction cannot be replaced
- For time-sensitive transactions where replacement could cause issues
- When using services that don't support RBF transactions

**Note:** Disabling RBF makes transactions final - they cannot be replaced even if stuck with low fees.

### Transaction Replacement

**By default, the tool avoids reusing UTXOs from pending transactions.** This prevents accidental transaction replacement and allows multiple transactions to coexist in the mempool.

**To explicitly replace a pending transaction:**
```bash
npm run wallet:transact -- --to bc1q... --amount 0.0001 --replace-tx
```

The `--replace-tx` flag allows the transaction to reuse UTXOs that are already spent in pending transactions. When replacing:
- The new transaction must have a higher fee than the original
- RBF must be enabled (it is by default)
- The original transaction will be replaced in the mempool

**When to use `--replace-tx`:**
- To bump the fee on a stuck transaction
- To update the message or recipient of a pending transaction
- To cancel a transaction by sending funds back to yourself with higher fee

**Default behavior (without `--replace-tx`):**
- Only uses UTXOs that are not spent in pending transactions
- Allows multiple transactions to be submitted simultaneously
- Each transaction uses different UTXOs and coexists in the mempool

### Transaction Structure

```
Inputs:  UTXOs from your address
Outputs: 
  - Recipient output (minimum 546 sats dust, or specified amount)
  - OP_RETURN output (if message provided)
  - Change output (back to your address)
```

**Important:** The tool always sends at least 546 satoshis (dust limit) to the recipient address, even when amount is set to 0. This ensures:
- The recipient sees the transaction in their wallet
- They can view the OP_RETURN message associated with it
- The transaction is properly indexed by block explorers

## Security Notes

⚠️ **Important Security Considerations:**

1. **Never share your private key or passphrase**
2. **Use environment variables** for sensitive data, not command-line arguments
3. **The .env file should never be committed** to version control (already in .gitignore)
4. **Test with small amounts** first on testnet
5. **Verify addresses** before sending real BTC
6. **This tool does NOT broadcast transactions** - you must do that separately

## Development

### Project Structure

```
bip38-messages/
├── src/
│   ├── lib/
│   │   └── wallet.ts          # Core wallet functions
│   ├── cli/
│   │   ├── wallet-load.ts     # Load wallet command
│   │   └── wallet-transact.ts # Transaction command
├── dist/                       # Compiled JavaScript
├── package.json
├── tsconfig.json
└── README.md
```

### Building

```bash
npm run build
```

### Running with tsx (Development)

```bash
npx tsx src/cli/wallet-load.ts --help
npx tsx src/cli/wallet-transact.ts --help
```

## Troubleshooting

### "Passphrase required for encrypted BIP38 keys"
- Ensure you provide a passphrase for encrypted keys (starting with 6P)
- Use `--passphrase` flag or second env var in `--env-vars`

### "Invalid private key format"
- Check that your key starts with `6P` for BIP38
- Or provide a valid WIF format key

### "No UTXOs provided"
- You need to query your address for unspent outputs
- Use Bitcoin CLI or block explorer APIs
- Provide UTXOs using `--utxos` flag

### "Message too long"
- OP_RETURN messages are limited to ~100KB with Bitcoin Core v30+
- For messages > 80 bytes, use `--rpc-url` with a Bitcoin Core v30+ node
- Keep your messages reasonable to avoid high transaction fees

### "Bitcoin Core version check failed"
- Your RPC node is running Bitcoin Core < v30.0.0
- **Solution:** 
  - Upgrade to Bitcoin Core v30.0.0 or higher for messages > 80 bytes
  - Or reduce message size to 80 bytes or less
  - Or use `--skip-version-check` (not recommended - transaction may fail)

## Future Enhancements

- [x] Built-in UTXO fetching from block explorers ✅
- [x] Automatic transaction broadcasting ✅
- [x] Bitcoin Core RPC node support ✅
- [x] Bitcoin Core version verification ✅
- [ ] Support for additional address types (P2PKH, P2SH-P2WPKH)
- [ ] Multi-signature support
- [ ] Hardware wallet integration
- [ ] QR code generation for addresses

## License

MIT

## Disclaimer

This software is provided "as is", without warranty of any kind. Use at your own risk. Always test with small amounts first.


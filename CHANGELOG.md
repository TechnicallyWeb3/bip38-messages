# Changelog

All notable changes to this project will be documented in this file.

## [1.2.0] - 2024-12-12

### Added
- ✨ **Automatic Transaction Broadcasting** - Transactions are now automatically broadcast to the network!
  - No need to manually broadcast transactions anymore
  - Displays transaction ID and explorer link after broadcast
  - Works with both mainnet and testnet
- 🎯 New `--sign-only` flag to only sign without broadcasting
  - Useful for manual review before broadcasting
  - Outputs transaction hex for manual broadcast
- 📦 New `broadcast.ts` module with utilities:
  - `broadcastTransaction()` - Broadcast to Blockstream API
  - `validateTransactionHex()` - Validate transaction before broadcast

### Changed
- 🔄 Default behavior: Transactions are now broadcast automatically
- 📝 Updated documentation to reflect automatic broadcasting
- 🎨 Improved transaction output with TXID and explorer links

### Improved
- Better error handling for broadcast failures
- More informative success messages
- Fallback to hex output if broadcast fails

## [1.1.0] - 2024-12-12

### Added
- ✨ **Automatic UTXO Fetching** - UTXOs are now automatically fetched from Blockstream API
  - No need to manually provide `--utxos` flag anymore
  - Automatically selects optimal UTXOs for your transaction
  - Displays balance before creating transactions
  - Works with both mainnet and testnet
- 📦 New `utxo-fetcher.ts` module with utilities:
  - `fetchUTXOs()` - Fetch all UTXOs for an address
  - `fetchConfirmedUTXOs()` - Fetch only confirmed UTXOs
  - `selectUTXOs()` - Optimal UTXO selection algorithm
  - `getBalance()` - Get address balance

### Changed
- 🔄 `--utxos` flag is now optional (was effectively required before)
- 📝 Updated documentation to reflect automatic UTXO fetching
- 🎨 Improved transaction output with balance information

### Improved
- Better error messages when no UTXOs are found
- More informative console output during transaction creation

## [1.0.0] - 2024-12-12

### Added
- 🎉 Initial release
- BIP38 key decryption support
- Native SegWit (P2WPKH) address generation
- OP_RETURN message embedding
- Ballet Real Bitcoin card support
- Two CLI commands:
  - `wallet:load` - Load and display wallet address
  - `wallet:transact` - Create Bitcoin transactions
- Environment variable support for secure key management
- Comprehensive documentation:
  - README.md
  - QUICKSTART.md
  - USAGE.md
  - HELP.md
  - INSTALL.md
  - PROJECT.md
- Support for both mainnet and testnet
- Manual UTXO provision via `--utxos` flag
- TypeScript support with full type definitions


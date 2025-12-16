# Changelog

All notable changes to this project will be documented in this file.

## [1.3.5] - 2024-12-13

### Added
- ✨ **`--replace-tx` flag** - Explicit control over transaction replacement
  - New flag to allow replacing pending transactions by reusing their UTXOs
  - Requires RBF to be enabled (default behavior)
  - Must provide higher fee than original transaction

### Fixed
- 🐛 **Critical: UTXO reuse prevention** - Prevents accidental transaction replacement
  - By default, filters out UTXOs that are already spent in pending transactions
  - Allows multiple transactions to coexist in the mempool using different UTXOs
  - Fixes "insufficient fee, rejecting replacement" errors when submitting multiple transactions
  - Queries mempool for pending transactions and excludes their spent UTXOs
  - Only reuses UTXOs when `--replace-tx` is explicitly provided

### Changed
- 🔄 UTXO fetching now checks for pending transactions by default
- 📝 Updated documentation with transaction replacement behavior
- 🎨 Console shows warning when `--replace-tx` is used
- 💡 Better error messages when no UTXOs are available

## [1.3.4] - 2024-12-12

### Added
- ✨ **Optional `--to` flag** - Create data-only transactions without a recipient
  - Omit `--to` to create a transaction with only OP_RETURN data + change
  - Useful for storing data on blockchain without touching any wallet
  - Validation ensures either `--to` or `--message` is provided
  - Added example for data-only transaction in help text

### Changed
- 🔄 `--to` is now optional (was required)
- 📝 Updated documentation and help text
- 🎨 Console shows "(none - data-only transaction)" when no recipient

## [1.3.3] - 2024-12-12

### Fixed
- 🐛 **Critical: Transaction "touch" fix** - Transactions now always send at least dust (546 sats) to recipient
  - Previously, amount=0 would skip creating output to recipient address
  - Recipient would never see the transaction or message
  - Now always creates recipient output with minimum 546 sats
  - Ensures transactions appear in recipient's wallet history
  - Properly associates OP_RETURN messages with recipient address

### Changed
- 📝 Updated documentation to reflect dust amount behavior
- 🎨 Console output now shows "(+ 546 sats dust to recipient)" when amount=0

## [1.3.2] - 2024-12-12

### Added
- ✨ **RBF (Replace-By-Fee) Support** - Transactions now support RBF by default
  - RBF enabled by default (sequence = 0xFFFFFFFE)
  - New `--disable-rbf` flag to disable RBF when needed
  - Allows fee bumping for stuck transactions
  - Console output shows RBF status

### Changed
- 🔄 RBF is now enabled by default for all transactions
- 📝 Updated documentation with RBF information

## [1.3.1] - 2024-12-12

### Changed
- 🔄 **Switched from Blockstream to mempool API** - Now using mempool.space for all API calls
  - Updated broadcast endpoint to mempool.space
  - Updated UTXO fetching to mempool.space
  - Updated all explorer links to mempool.space
  - mempool API supports large OP_RETURN data (up to 100KB)
- 📝 Updated all documentation to reflect mempool API usage
- 🎨 Updated console messages and help text

### Improved
- Better support for large OP_RETURN messages via mempool API
- More accurate API endpoint references throughout codebase

## [1.3.0] - 2024-12-12

### Added
- ✨ **Bitcoin Core RPC Node Support** - Connect to your own Bitcoin Core node!
  - New `--rpc-url`, `--rpc-user`, and `--rpc-password` options
  - Direct transaction broadcasting to Bitcoin Core RPC nodes
  - Support for environment variables: `BITCOIN_RPC_URL`, `BITCOIN_RPC_USER`, `BITCOIN_RPC_PASSWORD`
- 🔍 **Bitcoin Core Version Verification** - Automatic version checking for large messages
  - Verifies Bitcoin Core v30+ when using messages > 80 bytes
  - Displays detected version and requirements
  - New `--skip-version-check` flag to bypass verification (not recommended)
- 📦 Enhanced `broadcast.ts` module with new utilities:
  - `getBitcoinCoreVersion()` - Query Bitcoin Core version from RPC node
  - `verifyBitcoinCoreVersion30()` - Verify node supports v30+ features
  - `broadcastViaRPC()` - Broadcast transactions via Bitcoin Core RPC

### Changed
- 📈 Increased OP_RETURN message limit from 80 bytes to ~100KB (with Bitcoin Core v30+)
- 📝 Updated all documentation to reflect 100KB limit and RPC configuration
- ⚠️ Added warnings when using mempool API with messages > 80 bytes
- 🎨 Improved help text with RPC configuration examples

### Improved
- Better error messages for version compatibility issues
- More informative console output showing detected Bitcoin Core versions
- Enhanced security with support for RPC authentication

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
  - `broadcastTransaction()` - Broadcast to mempool API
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
- ✨ **Automatic UTXO Fetching** - UTXOs are now automatically fetched from mempool API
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


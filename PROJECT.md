# BIP38 Messages - Project Documentation

## Project Overview

**BIP38 Messages** is a command-line utility for managing Bitcoin wallets with BIP38 encrypted private keys. It's specifically designed to work with Ballet Real Bitcoin cards and supports creating transactions with OP_RETURN messages.

### Key Features

- ✅ BIP38 encrypted key decryption
- ✅ Native SegWit (P2WPKH) address generation
- ✅ OP_RETURN message embedding
- ✅ Ballet Real Bitcoin card compatibility
- ✅ Environment variable support
- ✅ Mainnet and testnet support
- ✅ Comprehensive CLI interface

## Project Structure

```
bip38-messages/
├── src/
│   ├── cli/
│   │   ├── wallet-load.ts       # CLI: Load wallet command
│   │   └── wallet-transact.ts   # CLI: Transaction command
│   ├── lib/
│   │   └── wallet.ts            # Core: Wallet functions
│   ├── types/
│   │   └── index.ts             # Types: TypeScript definitions
│   └── index.ts                 # Main: Library entry point
├── dist/                         # Compiled JavaScript (generated)
├── package.json                  # NPM: Dependencies & scripts
├── tsconfig.json                 # TypeScript: Compiler config
├── .npmignore                    # NPM: Publish exclusions
├── LICENSE                       # MIT License
├── README.md                     # Main documentation
├── USAGE.md                      # Detailed usage guide
├── QUICKSTART.md                 # Quick start guide
├── HELP.md                       # Command reference
└── PROJECT.md                    # This file
```

## Architecture

### Core Components

#### 1. Wallet Library (`src/lib/wallet.ts`)

**Functions:**
- `decryptBIP38Key()` - Decrypt BIP38 encrypted keys
- `createTransaction()` - Create and sign Bitcoin transactions
- `validateAddress()` - Validate Bitcoin addresses

**Key Technologies:**
- `bip38` - BIP38 encryption/decryption
- `bitcoinjs-lib` - Bitcoin transaction creation
- `ecpair` - Elliptic curve key pair management
- `tiny-secp256k1` - Cryptographic operations

#### 2. CLI Commands (`src/cli/`)

**wallet-load.ts:**
- Loads BIP38 encrypted wallets
- Displays address and public key
- Supports environment variables
- Network selection (mainnet/testnet)

**wallet-transact.ts:**
- Creates Bitcoin transactions
- Embeds OP_RETURN messages
- Signs transactions
- Outputs transaction hex for broadcasting

#### 3. Type Definitions (`src/types/`)

TypeScript interfaces for:
- Wallet information
- UTXOs
- Transaction options
- CLI options

### Data Flow

```
User Input (CLI)
    ↓
Environment Variables (.env)
    ↓
CLI Parser (Commander)
    ↓
Wallet Library
    ↓
Bitcoin Libraries (bip38, bitcoinjs-lib)
    ↓
Output (Address/Transaction Hex)
```

## Technical Specifications

### Address Types

**P2WPKH (Pay to Witness Public Key Hash)**
- Format: `bc1q...` (mainnet), `tb1q...` (testnet)
- Type: Native SegWit
- Benefits: Lower fees, better privacy

### Transaction Structure

```
Transaction {
  version: 2
  inputs: [
    {
      txid: previous_transaction_id
      vout: output_index
      witnessUtxo: {
        script: P2WPKH_script
        value: amount_in_satoshis
      }
    }
  ]
  outputs: [
    {
      address: recipient_address
      value: amount_to_send
    },
    {
      script: OP_RETURN <message>
      value: 0
    },
    {
      address: change_address
      value: change_amount
    }
  ]
}
```

### OP_RETURN Format

- Opcode: `0x6a` (OP_RETURN)
- Max size: ~80 bytes
- Use cases: Timestamping, proof of existence, messages
- Non-spendable output

### BIP38 Format

**Encrypted Key Structure:**
- Prefix: `0x0142` (non-EC-multiplied)
- Length: 39 bytes
- Base58 encoded
- Starts with: `6P`

**Decryption Process:**
1. Base58 decode
2. Verify checksum
3. Derive key from passphrase (scrypt)
4. Decrypt with AES-256-CBC
5. Verify result

## Dependencies

### Production Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `bip38` | ^4.0.0 | BIP38 encryption/decryption |
| `bitcoinjs-lib` | ^6.1.5 | Bitcoin transaction creation |
| `commander` | ^11.1.0 | CLI argument parsing |
| `dotenv` | ^16.3.1 | Environment variable loading |
| `ecpair` | ^2.1.0 | Key pair management |
| `tiny-secp256k1` | ^2.2.3 | Cryptographic operations |

### Development Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `@types/node` | ^20.10.5 | Node.js type definitions |
| `tsx` | ^4.7.0 | TypeScript execution |
| `typescript` | ^5.3.3 | TypeScript compiler |

## NPM Scripts

| Script | Command | Purpose |
|--------|---------|---------|
| `build` | `tsc` | Compile TypeScript to JavaScript |
| `wallet:load` | Build + run wallet-load | Load wallet CLI |
| `wallet:transact` | Build + run wallet-transact | Transaction CLI |
| `dev` | `tsx` | Development execution |
| `prepare` | `npm run build` | Pre-publish build |

## Configuration Files

### package.json
- Project metadata
- Dependencies
- NPM scripts
- Binary definitions

### tsconfig.json
- TypeScript compiler options
- Target: ES2022
- Module: ES2022
- Strict mode enabled
- Source maps enabled

### .npmignore
- Excludes source files from NPM package
- Includes only compiled dist/ folder

## Environment Variables

### Standard Variables

```env
PRIVATE_KEY=6PnXXX...
PASSPHRASE=secret
```

### Custom Variables

Any variable names can be used with `--env-vars` flag:

```env
WALLET_A_KEY=6PnXXX...
WALLET_A_PASS=secret1
```

## Security Considerations

### Best Practices

1. ✅ Use environment variables for sensitive data
2. ✅ Never commit `.env` files
3. ✅ Test on testnet first
4. ✅ Verify all addresses
5. ✅ Use strong passphrases

### Threat Model

**Protected Against:**
- Private key exposure in command history
- Accidental commits of sensitive data
- Unauthorized access to encrypted keys

**Not Protected Against:**
- Malware on the host system
- Physical access to the machine
- Weak passphrases
- Social engineering

### Recommendations

1. Run on secure, offline machines for large amounts
2. Use hardware wallets for long-term storage
3. Test thoroughly before production use
4. Keep backups of encrypted keys and passphrases
5. Audit the source code before use

## Ballet Real Bitcoin Cards

### Card Specifications

**Physical Features:**
- Tamper-evident stickers
- Private key panel (scratch-off)
- Passphrase panel (scratch-off)
- Public address (visible)

**Technical Specifications:**
- Key Type: BIP38 encrypted
- Address Type: P2WPKH (Native SegWit)
- Network: Bitcoin mainnet
- Passphrase Format: 24 chars, 6 groups of 4

### Compatibility

This utility is **fully compatible** with Ballet cards:
- ✅ Supports BIP38 decryption
- ✅ Generates P2WPKH addresses
- ✅ Matches Ballet's address format
- ✅ Works with Ballet's passphrase format

### Usage with Ballet Cards

1. Scratch off private key panel
2. Scratch off passphrase panel
3. Load wallet using this utility
4. Verify address matches card
5. Create transactions as needed

## Development

### Building

```bash
npm install
npm run build
```

### Testing

```bash
# Test on testnet
npm run wallet:load -- \
  --private-key 6PnXXX... \
  --passphrase "test" \
  --network testnet
```

### Debugging

```bash
# Use tsx for development
npx tsx src/cli/wallet-load.ts --help
```

### Code Style

- TypeScript strict mode
- ES2022 target
- ESM modules
- Async/await patterns
- Comprehensive error handling

## Future Enhancements

### Planned Features

- [ ] Additional address types (P2PKH, P2SH-P2WPKH)
- [x] Built-in UTXO fetching ✅
- [x] Automatic transaction broadcasting ✅
- [ ] Multi-signature support
- [ ] Hardware wallet integration
- [ ] QR code generation
- [ ] Transaction fee estimation
- [x] RBF (Replace-By-Fee) support ✅
- [x] Transaction replacement control ✅
- [ ] CPFP (Child-Pays-For-Parent)
- [ ] Batch transactions

### Potential Improvements

- [ ] Interactive mode
- [ ] Configuration file support
- [ ] Transaction history
- [ ] Address book
- [ ] Multi-wallet management
- [ ] GUI version
- [ ] Mobile app
- [ ] Web interface

## API Reference

### decryptBIP38Key()

```typescript
function decryptBIP38Key(
  encryptedKey: string,
  passphrase?: string,
  network?: bitcoin.Network
): WalletInfo
```

**Parameters:**
- `encryptedKey` - BIP38 encrypted key or WIF
- `passphrase` - Decryption passphrase (optional for WIF)
- `network` - Bitcoin network (default: mainnet)

**Returns:**
- `WalletInfo` object with address, keys, and network

### createTransaction()

```typescript
function createTransaction(
  fromWIF: string,
  toAddress: string,
  amount?: number,
  message?: string,
  utxos?: UTXO[],
  network?: bitcoin.Network
): string
```

**Parameters:**
- `fromWIF` - Private key in WIF format
- `toAddress` - Recipient address
- `amount` - Amount in BTC (default: 0)
- `message` - OP_RETURN message (optional)
- `utxos` - Array of UTXOs (required)
- `network` - Bitcoin network (default: mainnet)

**Returns:**
- Signed transaction hex string

### validateAddress()

```typescript
function validateAddress(
  address: string,
  network?: bitcoin.Network
): boolean
```

**Parameters:**
- `address` - Bitcoin address to validate
- `network` - Bitcoin network (default: mainnet)

**Returns:**
- `true` if valid, `false` otherwise

## Testing Strategy

### Manual Testing

1. **Unit Testing:**
   - Test each function independently
   - Verify address generation
   - Validate transaction creation

2. **Integration Testing:**
   - Test CLI commands
   - Verify environment variable handling
   - Test error scenarios

3. **End-to-End Testing:**
   - Complete workflow on testnet
   - Verify transaction broadcasting
   - Check OP_RETURN messages

### Test Cases

**Wallet Loading:**
- ✅ Load with CLI arguments
- ✅ Load from environment variables
- ✅ Mixed CLI and env vars
- ✅ Mainnet and testnet
- ✅ Error handling

**Transaction Creation:**
- ✅ Send BTC with message
- ✅ Message-only transaction
- ✅ No message transaction
- ✅ With/without UTXOs
- ✅ Error handling

## Troubleshooting

### Common Issues

1. **"Cannot find module"**
   - Run `npm install`
   - Run `npm run build`

2. **"Passphrase required"**
   - Provide passphrase for BIP38 keys
   - Use `--passphrase` or env var

3. **"Invalid address"**
   - Check address format
   - Verify network (mainnet/testnet)

4. **"No UTXOs provided"**
   - Query address for UTXOs
   - Provide via `--utxos` flag

## Resources

### Documentation
- `README.md` - Main documentation
- `USAGE.md` - Usage guide
- `QUICKSTART.md` - Quick start
- `HELP.md` - Command reference
- `PROJECT.md` - This file

### External Resources
- [BIP38 Specification](https://github.com/bitcoin/bips/blob/master/bip-0038.mediawiki)
- [Bitcoin Developer Docs](https://developer.bitcoin.org/)
- [SegWit Benefits](https://bitcoincore.org/en/2016/01/26/segwit-benefits/)
- [Ballet Wallet](https://www.ballet.com/)

## License

MIT License - See LICENSE file for details

## Disclaimer

This software is provided "as is", without warranty of any kind. Use at your own risk. Always test with small amounts first. The authors are not responsible for any loss of funds.

## Contributing

Contributions are welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Support

For issues or questions:
1. Check the documentation
2. Review error messages
3. Test on testnet
4. Verify your inputs

## Version History

### v1.0.0 (Current)
- Initial release
- BIP38 decryption
- P2WPKH address generation
- OP_RETURN messages
- CLI interface
- Ballet card support

## Acknowledgments

- Bitcoin Core developers
- BIP38 specification authors
- bitcoinjs-lib contributors
- Ballet Wallet team
- Open source community


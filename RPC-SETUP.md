# Bitcoin Core RPC Setup Guide

This guide explains how to configure and use Bitcoin Core RPC with the bip38-messages utility.

## Why Use Bitcoin Core RPC?

- ✅ Support for messages > 80 bytes (up to 100KB with Bitcoin Core v30+)
- ✅ Direct control over your node
- ✅ Automatic version verification
- ✅ No reliance on third-party APIs for broadcasting

## Requirements

- Bitcoin Core v30.0.0 or higher (for messages > 80 bytes)
- RPC server enabled in bitcoin.conf
- RPC credentials configured

## Bitcoin Core Configuration

### 1. Edit `bitcoin.conf`

Add these lines to your `bitcoin.conf` file:

```conf
# Enable RPC server
server=1

# RPC credentials
rpcuser=your_username
rpcpassword=your_secure_password

# RPC bind address (localhost only for security)
rpcbind=127.0.0.1

# RPC port (default: 8332 for mainnet, 18332 for testnet)
rpcport=8332

# Allow RPC connections
rpcallowip=127.0.0.1
```

### 2. Restart Bitcoin Core

After editing `bitcoin.conf`, restart Bitcoin Core for changes to take effect.

### 3. Verify Connection

Test your RPC connection:

```bash
bitcoin-cli getnetworkinfo
```

If successful, you should see network information including the Bitcoin Core version.

## Using RPC with bip38-messages

### Method 1: Command-Line Options

```bash
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --message "Your message here (can be > 80 bytes)" \
  --rpc-url http://localhost:8332 \
  --rpc-user your_username \
  --rpc-password your_secure_password \
  --env-vars PRIVATE_KEY,PASSPHRASE
```

### Method 2: Environment Variables

Add to your `.env` file:

```env
# Bitcoin Core RPC Configuration
BITCOIN_RPC_URL=http://localhost:8332
BITCOIN_RPC_USER=your_username
BITCOIN_RPC_PASSWORD=your_secure_password

# Your wallet credentials
PRIVATE_KEY=6PnXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
PASSPHRASE=your-secret-passphrase-here
```

Then run:

```bash
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --message "Your large message here"
```

## Version Verification

The tool automatically verifies your Bitcoin Core version when:
- Using RPC configuration (`--rpc-url` or `BITCOIN_RPC_URL`)
- Broadcasting messages larger than 80 bytes

### What Happens During Verification

1. Tool connects to your RPC node
2. Queries `getnetworkinfo` to get version
3. Verifies version is v30.0.0 or higher
4. Proceeds with transaction if version check passes

### Example Output

```
🔍 Verifying Bitcoin Core version (requires v30+ for OP_RETURN > 80 bytes)...
✅ Bitcoin Core version verified: v30.0.0

🔐 Preparing transaction...
```

### If Version Check Fails

```
❌ Error: Bitcoin Core version check failed
   Detected version: v25.0.0
   Required: v30.0.0 or higher
   Your message size: 150 bytes (requires v30+)

💡 Options:
   1. Upgrade your Bitcoin Core node to v30.0.0 or higher
   2. Use --skip-version-check (not recommended - transaction may fail)
   3. Reduce message size to 80 bytes or less
```

## Skipping Version Check (Not Recommended)

If you want to bypass the version check:

```bash
npm run wallet:transact -- \
  --to bc1q... \
  --message "Large message" \
  --rpc-url http://localhost:8332 \
  --skip-version-check
```

⚠️ **Warning:** Skipping the version check may result in transaction rejection if your node doesn't support large OP_RETURN data.

## Testnet Configuration

For testnet, use port 18332:

```env
BITCOIN_RPC_URL=http://localhost:18332
BITCOIN_RPC_USER=your_username
BITCOIN_RPC_PASSWORD=your_secure_password
```

And add `--network testnet` to your command:

```bash
npm run wallet:transact -- \
  --network testnet \
  --to tb1q... \
  --message "Testnet message"
```

## Security Best Practices

1. ✅ **Use strong RPC passwords** - Generate random, complex passwords
2. ✅ **Bind to localhost only** - Use `rpcbind=127.0.0.1` in bitcoin.conf
3. ✅ **Use environment variables** - Store credentials in `.env`, not command line
4. ✅ **Never commit `.env`** - Already in .gitignore
5. ✅ **Firewall rules** - Ensure RPC port is not exposed to the internet

## Troubleshooting

### "Connection refused"
- Ensure Bitcoin Core is running
- Check `bitcoin.conf` has `server=1`
- Verify RPC port is correct (8332 for mainnet, 18332 for testnet)

### "401 Unauthorized"
- Check RPC username and password
- Ensure credentials match bitcoin.conf

### "Version check failed"
- Upgrade Bitcoin Core to v30.0.0 or higher
- Or reduce message size to 80 bytes or less

### "Transaction rejected"
- Your node may not support large OP_RETURN (< v30)
- Try with `--sign-only` to inspect transaction before broadcasting

## Fallback to mempool API

If you don't configure RPC, the tool automatically falls back to mempool API:

```bash
# This uses mempool API (no RPC configured)
npm run wallet:transact -- \
  --to bc1q... \
  --message "Your message (mempool supports large OP_RETURN data)"
```

✅ **Note:** mempool API supports large OP_RETURN data (up to 100KB), but version verification is not available. Use RPC for version verification.

## Additional Resources

- [Bitcoin Core RPC Documentation](https://developer.bitcoin.org/reference/rpc/)
- [Bitcoin Core v30 Release Notes](https://bitcoincore.org/en/releases/30.0/)
- [OP_RETURN Data Limit Discussion](https://github.com/bitcoin/bitcoin/pull/29515)

## Questions?

If you encounter issues, check:
1. Bitcoin Core is running and synced
2. RPC credentials are correct
3. Firewall allows localhost connections
4. Bitcoin Core version is v30+ for large messages


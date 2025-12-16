#!/usr/bin/env node

import { Command } from 'commander';
import { config } from 'dotenv';
import { decryptBIP38Key, createTransaction, validateAddress } from '../lib/wallet.js';
import { fetchConfirmedUTXOs, selectUTXOs, getBalance } from '../lib/utxo-fetcher.js';
import { broadcastTransaction, validateTransactionHex, verifyBitcoinCoreVersion30, getBitcoinCoreVersion, type RPCConfig } from '../lib/broadcast.js';
import * as bitcoin from 'bitcoinjs-lib';

// Load environment variables
config();

const program = new Command();

program
  .name('wallet:transact')
  .description('Create a Bitcoin transaction with optional OP_RETURN message')
  .version('1.0.0')
  .option('-t, --to <address>', 'Recipient Bitcoin address (optional - if omitted, message-only transaction)')
  .option('-a, --amount <amount>', 'Amount to send in BTC', '0')
  .option('-m, --message <message>', 'Message to store using OP_RETURN')
  .option('-k, --private-key <key>', 'BIP38 encrypted private key (starts with 6P)')
  .option('-p, --passphrase <passphrase>', 'Passphrase to decrypt the BIP38 key')
  .option(
    '-e, --env-vars <vars>',
    'Environment variable names for key and passphrase (comma-separated, up to 2)',
  )
  .option(
    '-n, --network <network>',
    'Bitcoin network (mainnet or testnet)',
    'mainnet'
  )
  .option(
    '--utxos <utxos>',
    'JSON string of UTXOs to spend (optional - auto-fetched if not provided)',
  )
  .option(
    '-s, --sign-only',
    'Only sign the transaction without broadcasting (output hex for manual broadcast)',
  )
  .option(
    '--rpc-url <url>',
    'Bitcoin Core RPC URL (e.g., http://localhost:8332)',
  )
  .option(
    '--rpc-user <user>',
    'Bitcoin Core RPC username',
  )
  .option(
    '--rpc-password <password>',
    'Bitcoin Core RPC password',
  )
  .option(
    '--skip-version-check',
    'Skip Bitcoin Core v30 version check (not recommended for messages > 80 bytes)',
  )
  .option(
    '--disable-rbf',
    'Disable RBF (Replace-By-Fee). By default, RBF is enabled to allow fee bumping',
  )
  .option(
    '--replace-tx',
    'Allow replacing pending transactions by reusing their UTXOs (requires RBF)',
  )
  .helpOption('-h, --help', 'Display help for command')
  .addHelpText(
    'after',
    `
Examples:
  $ wallet:transact --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh --amount 0.0001 --message "Hello Bitcoin"
  $ wallet:transact --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh --message "Storage only" --env-vars PRIVATE_KEY,PASSPHRASE
  $ wallet:transact --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh --amount 0.00005
  
  # Data-only transaction (no recipient, just store message on blockchain)
  $ wallet:transact --message "Permanent record on blockchain" --env-vars PRIVATE_KEY,PASSPHRASE
  
  # Using Bitcoin Core RPC node (recommended for large messages)
  $ wallet:transact --to bc1q... --message "Large message..." --rpc-url http://localhost:8332 --rpc-user myuser --rpc-password mypass
  
UTXO Format:
  --utxos '[{"txid":"abc123...","vout":0,"value":100000}]'
  
  Where:
    - txid: Transaction ID of the unspent output
    - vout: Output index
    - value: Amount in satoshis

Environment Variables:
  When using --env-vars, specify up to 2 comma-separated variable names:
  - First variable: Private key (BIP38 encrypted)
  - Second variable: Passphrase (optional)
  
  RPC Configuration (optional):
  - BITCOIN_RPC_URL: Bitcoin Core RPC URL
  - BITCOIN_RPC_USER: RPC username
  - BITCOIN_RPC_PASSWORD: RPC password

 Notes:
   - --to is optional: omit to create a data-only transaction (no recipient touched)
   - When --to is provided, 546 sats (dust) is sent to ensure recipient sees the tx
   - Message is stored using OP_RETURN (max 100KB with Bitcoin Core v30+)
   - Supports Ballet Real Bitcoin cards (SegWit)
   - UTXOs are automatically fetched from blockchain if not provided
   - By default, UTXOs spent in pending transactions are excluded
   - Use --replace-tx to allow replacing pending transactions (requires RBF)
   - Transactions are automatically broadcast unless --sign-only is used
   - Use --sign-only to only sign and output hex for manual broadcast
   - For messages > 80 bytes, use --rpc-url with Bitcoin Core v30+ node
   - RBF (Replace-By-Fee) is enabled by default - use --disable-rbf to disable
   
 ✅ By default, transactions are automatically broadcast to the network!
     Use --sign-only if you want to manually broadcast the transaction hex.
`
  );

program.parse();

const options = program.opts();

async function main() {
  try {
    let privateKey: string | undefined;
    let passphrase: string | undefined;

    // Parse env-vars if provided
    if (options.envVars) {
      const envVarNames = options.envVars.split(',').map((v: string) => v.trim());
      
      if (envVarNames.length > 2) {
        console.error('❌ Error: --env-vars accepts up to 2 comma-separated variable names');
        process.exit(1);
      }

      // First env var is always the private key
      if (envVarNames[0]) {
        privateKey = process.env[envVarNames[0]];
        if (!privateKey) {
          console.error(`❌ Error: Environment variable ${envVarNames[0]} not found`);
          process.exit(1);
        }
      }

      // Second env var is the passphrase (if provided)
      if (envVarNames[1]) {
        passphrase = process.env[envVarNames[1]];
      }
    }

    // Override with command-line options
    if (options.privateKey) {
      privateKey = options.privateKey;
    }
    if (options.passphrase) {
      passphrase = options.passphrase;
    }

    // Validate inputs
    if (!privateKey && !process.env.PRIVATE_KEY) {
      console.error('❌ Error: Private key must be provided via --private-key, --env-vars, or PRIVATE_KEY environment variable');
      console.log('\nRun "wallet:transact --help" for usage information');
      process.exit(1);
    }

    // Use PRIVATE_KEY from env if not provided
    if (!privateKey) {
      privateKey = process.env.PRIVATE_KEY;
    }
    if (!passphrase && process.env.PASSPHRASE) {
      passphrase = process.env.PASSPHRASE;
    }

    // Determine network
    const network =
      options.network === 'testnet'
        ? bitcoin.networks.testnet
        : bitcoin.networks.bitcoin;

    // Validate that at least --to or --message is provided
    if (!options.to && !options.message) {
      console.error('❌ Error: Either --to (recipient) or --message is required');
      console.error('   Use --to to send BTC to an address');
      console.error('   Use --message to store data on the blockchain');
      console.error('   Use both for a transaction that touches a wallet with a message');
      process.exit(1);
    }

    // Validate recipient address if provided
    if (options.to && !validateAddress(options.to, network)) {
      console.error(`❌ Error: Invalid recipient address: ${options.to}`);
      process.exit(1);
    }

    // Parse amount
    const amount = parseFloat(options.amount);
    if (isNaN(amount) || amount < 0) {
      console.error(`❌ Error: Invalid amount: ${options.amount}`);
      process.exit(1);
    }

    // Validate amount is 0 if no recipient (can't send BTC without a recipient)
    if (!options.to && amount > 0) {
      console.error('❌ Error: Cannot send BTC without a recipient address');
      console.error('   Use --to <address> to specify recipient, or set --amount 0');
      process.exit(1);
    }

    // Validate message length - OP_RETURN is now ~100KB
    if (options.message && Buffer.from(options.message, 'utf8').length > 100*1000) {
      console.error('❌ Error: Message too long (max 100KB)');
      process.exit(1);
    }

    // Check RPC configuration
    const rpcConfig: RPCConfig | undefined = options.rpcUrl ? {
      url: options.rpcUrl,
      username: options.rpcUser || process.env.BITCOIN_RPC_USER,
      password: options.rpcPassword || process.env.BITCOIN_RPC_PASSWORD,
    } : (process.env.BITCOIN_RPC_URL ? {
      url: process.env.BITCOIN_RPC_URL,
      username: process.env.BITCOIN_RPC_USER,
      password: process.env.BITCOIN_RPC_PASSWORD,
    } : undefined);

    // Verify Bitcoin Core version if using RPC and message > 80 bytes
    if (rpcConfig && options.message && !options.skipVersionCheck) {
      const messageSize = Buffer.from(options.message, 'utf8').length;
      if (messageSize > 80) {
        console.log('🔍 Verifying Bitcoin Core version (requires v30+ for OP_RETURN > 80 bytes)...');
        const isV30 = await verifyBitcoinCoreVersion30(rpcConfig);
        
        if (!isV30) {
          const version = await getBitcoinCoreVersion(rpcConfig);
          const versionStr = version 
            ? `v${Math.floor(parseInt(version) / 10000)}.${Math.floor((parseInt(version) % 10000) / 100)}.${parseInt(version) % 100}`
            : 'unknown';
          
          console.error('\n❌ Error: Bitcoin Core version check failed');
          console.error(`   Detected version: ${versionStr}`);
          console.error(`   Required: v30.0.0 or higher`);
          console.error(`   Your message size: ${messageSize} bytes (requires v30+)`);
          console.error('\n💡 Options:');
          console.error('   1. Upgrade your Bitcoin Core node to v30.0.0 or higher');
          console.error('   2. Use --skip-version-check (not recommended - transaction may fail)');
          console.error('   3. Reduce message size to 80 bytes or less');
          process.exit(1);
        }
        
        const version = await getBitcoinCoreVersion(rpcConfig);
        const versionStr = version 
          ? `v${Math.floor(parseInt(version) / 10000)}.${Math.floor((parseInt(version) % 10000) / 100)}.${parseInt(version) % 100}`
          : 'unknown';
        console.log(`✅ Bitcoin Core version verified: ${versionStr}\n`);
      }
    } else if (!rpcConfig && options.message && !options.signOnly) {
      const messageSize = Buffer.from(options.message, 'utf8').length;
      if (messageSize > 80) {
        console.warn('\n⚠️  Warning: Using mempool API (version unknown)');
        console.warn(`   Your message size: ${messageSize} bytes`);
        console.warn('   mempool API supports large OP_RETURN data, but version verification unavailable');
        console.warn('   Consider using --rpc-url to connect to your own v30+ node for version verification');
        console.warn('   Or use --sign-only to create transaction without broadcasting\n');
      }
    }

    console.log('🔐 Preparing transaction...\n');

    // Decrypt wallet
    const walletInfo = decryptBIP38Key(privateKey!, passphrase, network);
    console.log('✅ Wallet loaded');
    console.log('📍 From:       ', walletInfo.address);
    if (options.to) {
      console.log('📍 To:         ', options.to);
      console.log('💰 Amount:     ', amount, 'BTC', amount === 0 ? '(+ 546 sats dust to recipient)' : '');
    } else {
      console.log('📍 To:          (none - data-only transaction)');
    }
    if (options.message) {
      console.log('💬 Message:    ', options.message);
    }
    const disableRbf = options.disableRbf || false;
    console.log('🔄 RBF:        ', disableRbf ? 'Disabled' : 'Enabled (can replace with higher fee)');
    console.log();

    // Parse UTXOs if provided, otherwise fetch automatically
    let utxos;
    if (options.utxos) {
      try {
        utxos = JSON.parse(options.utxos);
        console.log(`📦 UTXOs:       ${utxos.length} input(s) provided (manual)`);
      } catch (error) {
        console.error('❌ Error: Invalid UTXOS JSON format');
        process.exit(1);
      }
    } else {
      // Automatically fetch UTXOs from mempool API
      console.log('🔍 Fetching UTXOs from blockchain...');
      try {
        // Allow pending spends only if --replace-tx is explicitly set
        const allowPendingSpends = options.replaceTx || false;
        const allUtxos = await fetchConfirmedUTXOs(walletInfo.address, network, allowPendingSpends);
        
        if (allUtxos.length === 0) {
          console.error('\n❌ Error: No confirmed UTXOs found for this address');
          console.error('   The address may have no funds or all transactions are unconfirmed');
          console.error(`   Address: ${walletInfo.address}`);
          console.log();
          console.log('💡 You can:');
          console.log('   1. Send Bitcoin to this address and wait for confirmation');
          const explorerUrl = network === bitcoin.networks.testnet
            ? `https://mempool.space/testnet/address/${walletInfo.address}`
            : `https://mempool.space/address/${walletInfo.address}`;
          console.log(`   2. Check your address on: ${explorerUrl}`);
          console.log(`   3. Wait for pending transactions to confirm`);
          if (!allowPendingSpends) {
            console.log(`   4. Use --replace-tx to replace pending transactions (requires higher fee)`);
          }
          process.exit(1);
        }

        // Calculate target amount in satoshis
        const targetSatoshis = Math.floor(amount * 100000000);
        
        // Select optimal UTXOs for this transaction
        utxos = selectUTXOs(allUtxos, targetSatoshis);
        
        // Calculate balance
        const balance = allUtxos.reduce((sum, u) => sum + u.value, 0);
        const balanceBTC = (balance / 100000000).toFixed(8);
        
        console.log(`✅ Found ${allUtxos.length} UTXO(s), using ${utxos.length} for this transaction`);
        console.log(`💰 Balance:     ${balanceBTC} BTC`);
        if (allowPendingSpends) {
          console.log(`⚠️  Replace mode: May reuse UTXOs from pending transactions`);
        }
      } catch (error) {
        console.error('\n❌ Error: Failed to fetch UTXOs from blockchain');
        if (error instanceof Error) {
          console.error(`   ${error.message}`);
        }
        console.log();
        console.log('💡 You can manually provide UTXOs using:');
        console.log('   --utxos \'[{"txid":"...","vout":0,"value":100000}]\'');
        process.exit(1);
      }
    }
    console.log();

    // Create transaction
    try {
      const disableRbf = options.disableRbf || false;
      const txHex = createTransaction(
        walletInfo.privateKeyWIF,
        options.to,
        amount,
        options.message,
        utxos,
        network,
        disableRbf
      );

      // Validate transaction hex before proceeding
      validateTransactionHex(txHex);

      if (options.signOnly) {
        // Sign-only mode: output hex for manual broadcast
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('✅ Transaction created and signed!');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        console.log('📄 Signed Transaction Hex:\n');
        console.log(txHex);
        console.log();
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('💡 Sign-only mode: Transaction not broadcast');
        console.log('   To broadcast manually:');
        console.log('   1. bitcoin-cli sendrawtransaction <hex>');
        const pushUrl = network === bitcoin.networks.testnet
          ? 'https://mempool.space/testnet/tx/push'
          : 'https://mempool.space/tx/push';
        console.log(`   2. Or visit: ${pushUrl}`);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
      } else {
        // Default mode: broadcast automatically
        console.log('📡 Broadcasting transaction to network...\n');
        
        try {
          const txid = await broadcastTransaction(txHex, network, rpcConfig);
          
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
          console.log('✅ Transaction broadcast successfully!');
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
          console.log('📄 Transaction ID (TXID):');
          console.log(txid);
          console.log();
          
          const explorerUrl = network === bitcoin.networks.testnet
            ? `https://mempool.space/testnet/tx/${txid}`
            : `https://mempool.space/tx/${txid}`;
          
          console.log('🔗 View on mempool:');
          console.log(explorerUrl);
          console.log();
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
          console.log('💡 Transaction is now in the mempool');
          console.log('   It will be confirmed in the next block');
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        } catch (error) {
          console.error('\n❌ Error: Failed to broadcast transaction');
          if (error instanceof Error) {
            console.error(`   ${error.message}`);
          }
          console.log();
          console.log('📄 Signed Transaction Hex (for manual broadcast):\n');
          console.log(txHex);
          console.log();
          console.log('💡 You can manually broadcast using:');
          console.log('   1. bitcoin-cli sendrawtransaction <hex>');
          const pushUrl = network === bitcoin.networks.testnet
            ? 'https://mempool.space/testnet/tx/push'
            : 'https://mempool.space/tx/push';
          console.log(`   2. Or visit: ${pushUrl}`);
          console.log();
          process.exit(1);
        }
      }
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('No UTXOs provided')) {
          console.log('⚠️  Cannot create transaction without UTXOs');
          console.log();
          console.log('To create a valid transaction, you need to:');
          console.log('1. Query your address for unspent outputs (UTXOs)');
          console.log('2. Provide them using the --utxos flag');
          console.log();
          console.log('Example:');
          console.log('  bitcoin-cli listunspent 1 9999999 \'["' + walletInfo.address + '"]\'');
          console.log();
          process.exit(1);
        }
        throw error;
      }
    }
  } catch (error) {
    if (error instanceof Error) {
      console.error('❌ Error:', error.message);
    } else {
      console.error('❌ Unknown error occurred');
    }
    process.exit(1);
  }
}

main();


#!/usr/bin/env node

import { Command } from 'commander';
import { config } from 'dotenv';
import { decryptBIP38Key } from '../lib/wallet.js';
import * as bitcoin from 'bitcoinjs-lib';

// Load environment variables
config();

const program = new Command();

program
  .name('wallet:load')
  .description('Load a BIP38 encrypted wallet and display the address')
  .version('1.0.0')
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
  .helpOption('-h, --help', 'Display help for command')
  .addHelpText(
    'after',
    `
Examples:
  $ wallet:load --private-key 6PnXXXXXXXXXXXXXX --passphrase "my-secret"
  $ wallet:load --env-vars PRIVATE_KEY,PASSPHRASE
  $ wallet:load --env-vars PRIVATE_KEY --passphrase "my-secret"
  
Environment Variables:
  When using --env-vars, specify up to 2 comma-separated variable names:
  - First variable: Private key (BIP38 encrypted)
  - Second variable: Passphrase (optional)
  
  Example .env file:
    PRIVATE_KEY=6PnXXXXXXXXXXXXXX
    PASSPHRASE=my-secret-passphrase

Notes:
  - Either --private-key or --env-vars must be provided
  - Passphrase is optional for unencrypted keys
  - Supports Ballet Real Bitcoin cards (SegWit/P2WPKH addresses)
  - Generates bc1q... (Native SegWit) addresses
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
        if (!passphrase) {
          console.error(`❌ Error: Environment variable ${envVarNames[1]} not found`);
          process.exit(1);
        }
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
    if (!privateKey) {
      console.error('❌ Error: Either --private-key or --env-vars must be provided');
      console.log('\nRun "wallet:load --help" for usage information');
      process.exit(1);
    }

    // Determine network
    const network =
      options.network === 'testnet'
        ? bitcoin.networks.testnet
        : bitcoin.networks.bitcoin;

    // Decrypt and load wallet
    console.log('🔓 Loading wallet...\n');
    
    const walletInfo = decryptBIP38Key(privateKey, passphrase, network);

    // Display wallet information
    console.log('✅ Wallet loaded successfully!\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📍 Address:     ', walletInfo.address);
    console.log('🔑 Public Key:  ', walletInfo.publicKey);
    console.log('🌐 Network:     ', options.network);
    console.log('💳 Type:        ', 'P2WPKH (Native SegWit)');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Save to environment (optional)
    if (!process.env.LOADED_ADDRESS) {
      console.log('💡 Tip: Your wallet is now loaded and ready for transactions');
      console.log('    Use wallet:transact to create and sign transactions\n');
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


/**
 * Type definitions for BIP38 Messages utility
 */

import type { UTXO } from '../lib/utxo-fetcher.js';

export interface WalletInfo {
  address: string;
  publicKey: string;
  privateKey: string;
  privateKeyWIF: string;
  network: any; // bitcoin.Network type
}

export interface TransactionOptions {
  fromWIF: string;
  toAddress: string;
  amount?: number;
  message?: string;
  utxos?: UTXO[];
  network?: any; // bitcoin.Network type
}

export interface LoadWalletOptions {
  privateKey?: string;
  passphrase?: string;
  envVars?: string;
  network?: string;
}

export interface TransactOptions {
  to: string;
  amount?: string;
  message?: string;
  privateKey?: string;
  passphrase?: string;
  envVars?: string;
  network?: string;
  utxos?: string;
}


/**
 * BIP38 Messages - Bitcoin Wallet Utility
 * 
 * Main entry point for the library
 */

export {
  decryptBIP38Key,
  createTransaction,
  validateAddress,
  WalletInfo,
} from './lib/wallet.js';

export {
  fetchUTXOs,
  fetchConfirmedUTXOs,
  selectUTXOs,
  getBalance,
  UTXO,
} from './lib/utxo-fetcher.js';

export {
  broadcastTransaction,
  validateTransactionHex,
} from './lib/broadcast.js';

export {
  TransactionOptions,
  LoadWalletOptions,
  TransactOptions,
} from './types/index.js';


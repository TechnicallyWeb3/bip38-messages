/**
 * UTXO Fetcher - Automatically fetch UTXOs from block explorers
 */

import * as bitcoin from 'bitcoinjs-lib';

export interface UTXO {
  txid: string;
  vout: number;
  value: number;
  status?: {
    confirmed: boolean;
    block_height?: number;
  };
}

interface MempoolUTXO {
  txid: string;
  vout: number;
  value: number;
  status?: {
    confirmed: boolean;
    block_height?: number;
  };
}

/**
 * Fetches UTXOs for a given address from mempool API
 * @param address - Bitcoin address to query
 * @param network - Bitcoin network (mainnet or testnet)
 * @returns Array of UTXOs
 */
export async function fetchUTXOs(
  address: string,
  network: bitcoin.Network = bitcoin.networks.bitcoin
): Promise<UTXO[]> {
  const isTestnet = network === bitcoin.networks.testnet;
  const baseUrl = isTestnet
    ? 'https://mempool.space/testnet/api'
    : 'https://mempool.space/api';

  const url = `${baseUrl}/address/${address}/utxo`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      if (response.status === 404) {
        // Address has no UTXOs
        return [];
      }
      throw new Error(`Failed to fetch UTXOs: ${response.statusText} (${response.status})`);
    }

    const utxos = await response.json() as MempoolUTXO[];

    // Transform the response to match our UTXO interface
    return utxos.map((utxo) => ({
      txid: utxo.txid,
      vout: utxo.vout,
      value: utxo.value,
      status: utxo.status,
    }));
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to fetch UTXOs: ${error.message}`);
    }
    throw new Error('Failed to fetch UTXOs: Unknown error');
  }
}

/**
 * Fetches pending (unconfirmed) transactions for an address
 * @param address - Bitcoin address to query
 * @param network - Bitcoin network
 * @returns Array of transaction IDs that are pending
 */
async function fetchPendingTransactions(
  address: string,
  network: bitcoin.Network = bitcoin.networks.bitcoin
): Promise<string[]> {
  const isTestnet = network === bitcoin.networks.testnet;
  const baseUrl = isTestnet
    ? 'https://mempool.space/testnet/api'
    : 'https://mempool.space/api';

  try {
    // Fetch transactions for this address
    const url = `${baseUrl}/address/${address}/txs`;
    const response = await fetch(url);
    
    if (!response.ok) {
      return []; // If error, assume no pending transactions
    }
    
    const txs = await response.json() as any[];
    
    // Filter for unconfirmed transactions and return their txids
    return txs
      .filter((tx: any) => tx.status && !tx.status.confirmed)
      .map((tx: any) => tx.txid);
  } catch (error) {
    // If we can't fetch, return empty array to be safe
    return [];
  }
}

/**
 * Fetches transaction details and returns input UTXOs
 * @param txid - Transaction ID
 * @param network - Bitcoin network
 * @returns Array of {txid, vout} objects representing spent UTXOs
 */
async function getTransactionInputs(
  txid: string,
  network: bitcoin.Network
): Promise<Array<{txid: string, vout: number}>> {
  const isTestnet = network === bitcoin.networks.testnet;
  const baseUrl = isTestnet
    ? 'https://mempool.space/testnet/api'
    : 'https://mempool.space/api';

  try {
    const url = `${baseUrl}/tx/${txid}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      return [];
    }
    
    const tx = await response.json() as any;
    return tx.vin.map((input: any) => ({
      txid: input.txid,
      vout: input.vout
    }));
  } catch (error) {
    return [];
  }
}

/**
 * Fetches confirmed UTXOs only
 * @param address - Bitcoin address to query
 * @param network - Bitcoin network
 * @param allowPendingSpends - If true, includes UTXOs that are spent in pending transactions (for RBF replacement)
 * @returns Array of confirmed UTXOs
 */
export async function fetchConfirmedUTXOs(
  address: string,
  network: bitcoin.Network = bitcoin.networks.bitcoin,
  allowPendingSpends: boolean = false
): Promise<UTXO[]> {
  const allUtxos = await fetchUTXOs(address, network);
  const confirmedUtxos = allUtxos.filter((utxo) => utxo.status?.confirmed);
  
  // If allowPendingSpends is true, return all confirmed UTXOs (old behavior for RBF replacement)
  if (allowPendingSpends) {
    return confirmedUtxos;
  }
  
  // Fetch pending transactions to filter out already-spent UTXOs
  const pendingTxIds = await fetchPendingTransactions(address, network);
  
  if (pendingTxIds.length === 0) {
    // No pending transactions, return all confirmed UTXOs
    return confirmedUtxos;
  }
  
  // Fetch all inputs from pending transactions
  const spentUtxosSet = new Set<string>();
  for (const txid of pendingTxIds) {
    const inputs = await getTransactionInputs(txid, network);
    for (const input of inputs) {
      // Create a unique key: "txid:vout"
      spentUtxosSet.add(`${input.txid}:${input.vout}`);
    }
  }
  
  // Filter out UTXOs that are spent in pending transactions
  const availableUtxos = confirmedUtxos.filter((utxo) => {
    const key = `${utxo.txid}:${utxo.vout}`;
    return !spentUtxosSet.has(key);
  });
  
  return availableUtxos;
}

/**
 * Selects optimal UTXOs for a given amount
 * Uses a simple greedy algorithm to minimize inputs
 * @param utxos - Available UTXOs
 * @param targetAmount - Target amount in satoshis
 * @param feeEstimate - Estimated fee per input in satoshis
 * @returns Selected UTXOs
 */
export function selectUTXOs(
  utxos: UTXO[],
  targetAmount: number,
  feeEstimate: number = 150
): UTXO[] {
  // Sort UTXOs by value (largest first) for greedy selection
  const sortedUtxos = [...utxos].sort((a, b) => b.value - a.value);

  const selected: UTXO[] = [];
  let totalValue = 0;
  let totalFees = 0;

  for (const utxo of sortedUtxos) {
    selected.push(utxo);
    totalValue += utxo.value;
    totalFees = selected.length * feeEstimate;

    // Check if we have enough to cover amount + fees
    if (totalValue >= targetAmount + totalFees + 546) {
      // 546 is dust limit for change
      return selected;
    }
  }

  // If we don't have enough, return all UTXOs
  return selected;
}

/**
 * Get address balance from UTXOs
 * @param address - Bitcoin address
 * @param network - Bitcoin network
 * @returns Balance in satoshis
 */
export async function getBalance(
  address: string,
  network: bitcoin.Network = bitcoin.networks.bitcoin
): Promise<number> {
  const utxos = await fetchConfirmedUTXOs(address, network);
  return utxos.reduce((sum, utxo) => sum + utxo.value, 0);
}


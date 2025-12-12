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

interface BlockstreamUTXO {
  txid: string;
  vout: number;
  value: number;
  status?: {
    confirmed: boolean;
    block_height?: number;
  };
}

/**
 * Fetches UTXOs for a given address from Blockstream API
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
    ? 'https://blockstream.info/testnet/api'
    : 'https://blockstream.info/api';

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

    const utxos = await response.json() as BlockstreamUTXO[];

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
 * Fetches confirmed UTXOs only
 * @param address - Bitcoin address to query
 * @param network - Bitcoin network
 * @returns Array of confirmed UTXOs
 */
export async function fetchConfirmedUTXOs(
  address: string,
  network: bitcoin.Network = bitcoin.networks.bitcoin
): Promise<UTXO[]> {
  const allUtxos = await fetchUTXOs(address, network);
  return allUtxos.filter((utxo) => utxo.status?.confirmed);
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


/**
 * Transaction Broadcasting - Broadcast signed transactions to the Bitcoin network
 */

import * as bitcoin from 'bitcoinjs-lib';

/**
 * Broadcasts a signed transaction to the Bitcoin network via Blockstream API
 * @param txHex - Signed transaction hex
 * @param network - Bitcoin network (mainnet or testnet)
 * @returns Transaction ID
 */
export async function broadcastTransaction(
  txHex: string,
  network: bitcoin.Network = bitcoin.networks.bitcoin
): Promise<string> {
  const isTestnet = network === bitcoin.networks.testnet;
  const baseUrl = isTestnet
    ? 'https://blockstream.info/testnet/api'
    : 'https://blockstream.info/api';

  const url = `${baseUrl}/tx`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: txHex,
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `Failed to broadcast transaction: ${response.statusText} (${response.status})`;
      
      // Try to parse error message if available
      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson.error) {
          errorMessage = `Failed to broadcast transaction: ${errorJson.error}`;
        }
      } catch {
        // If not JSON, use the text as-is
        if (errorText) {
          errorMessage = `Failed to broadcast transaction: ${errorText}`;
        }
      }
      
      throw new Error(errorMessage);
    }

    const txid = await response.text();
    
    // Remove quotes if present (some APIs return quoted strings)
    return txid.replace(/^["']|["']$/g, '');
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to broadcast transaction: ${error.message}`);
    }
    throw new Error('Failed to broadcast transaction: Unknown error');
  }
}

/**
 * Validates a transaction hex before broadcasting
 * @param txHex - Transaction hex to validate
 * @returns true if valid, throws error if invalid
 */
export function validateTransactionHex(txHex: string): boolean {
  if (!txHex || typeof txHex !== 'string') {
    throw new Error('Transaction hex is required');
  }

  // Remove whitespace
  const cleanHex = txHex.trim();

  // Check if it's valid hex
  if (!/^[0-9a-fA-F]+$/.test(cleanHex)) {
    throw new Error('Invalid transaction hex format');
  }

  // Check minimum length (a transaction must be at least a few bytes)
  if (cleanHex.length < 20) {
    throw new Error('Transaction hex is too short');
  }

  // Check if length is even (hex pairs)
  if (cleanHex.length % 2 !== 0) {
    throw new Error('Transaction hex has odd length');
  }

  return true;
}


/**
 * Transaction Broadcasting - Broadcast signed transactions to the Bitcoin network
 */

import * as bitcoin from 'bitcoinjs-lib';

export interface RPCConfig {
  url?: string;
  username?: string;
  password?: string;
}

/**
 * Gets Bitcoin Core version from RPC node
 * @param config - RPC configuration
 * @returns Version string (e.g., "300000" for v30.0.0) or null if unavailable
 */
export async function getBitcoinCoreVersion(
  config?: RPCConfig
): Promise<string | null> {
  if (!config?.url) {
    return null; // Using mempool API, can't check version
  }

  try {
    const auth = config.username && config.password
      ? Buffer.from(`${config.username}:${config.password}`).toString('base64')
      : null;

    const response = await fetch(config.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(auth && { Authorization: `Basic ${auth}` }),
      },
      body: JSON.stringify({
        jsonrpc: '1.0',
        id: 'version-check',
        method: 'getnetworkinfo',
        params: [],
      }),
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json() as { result?: { subversion?: string } };
    if (data.result?.subversion) {
      // Extract version from subversion string like "/Bitcoin Core:30.0.0/"
      const match = data.result.subversion.match(/:(\d+)\.(\d+)\.(\d+)/);
      if (match) {
        const major = parseInt(match[1], 10);
        const minor = parseInt(match[2], 10);
        const patch = parseInt(match[3], 10);
        // Return as integer: 300000 for v30.0.0
        return String(major * 10000 + minor * 100 + patch);
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Verifies Bitcoin Core version is v30 or higher
 * @param config - RPC configuration
 * @returns true if v30+, false otherwise
 */
export async function verifyBitcoinCoreVersion30(
  config?: RPCConfig
): Promise<boolean> {
  const version = await getBitcoinCoreVersion(config);
  if (!version) {
    return false; // Can't verify, assume not v30
  }
  const versionNum = parseInt(version, 10);
  return versionNum >= 300000; // v30.0.0 = 300000
}

/**
 * Broadcasts a signed transaction via RPC
 * @param txHex - Signed transaction hex
 * @param config - RPC configuration
 * @returns Transaction ID
 */
async function broadcastViaRPC(
  txHex: string,
  config: RPCConfig
): Promise<string> {
  const auth = config.username && config.password
    ? Buffer.from(`${config.username}:${config.password}`).toString('base64')
    : null;

  const response = await fetch(config.url!, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(auth && { Authorization: `Basic ${auth}` }),
    },
    body: JSON.stringify({
      jsonrpc: '1.0',
      id: 'broadcast',
      method: 'sendrawtransaction',
      params: [txHex],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = `Failed to broadcast transaction: ${response.statusText} (${response.status})`;
    
    try {
      const errorJson = JSON.parse(errorText);
      if (errorJson.error?.message) {
        errorMessage = `Failed to broadcast transaction: ${errorJson.error.message}`;
      } else if (errorJson.error) {
        errorMessage = `Failed to broadcast transaction: ${errorJson.error}`;
      }
    } catch {
      if (errorText) {
        errorMessage = `Failed to broadcast transaction: ${errorText}`;
      }
    }
    
    throw new Error(errorMessage);
  }

  const data = await response.json() as { result?: string; error?: { message?: string } | string };
  if (data.error) {
    const errorMsg = typeof data.error === 'string' ? data.error : (data.error.message || 'Unknown RPC error');
    throw new Error(`RPC error: ${errorMsg}`);
  }

  return data.result || '';
}

/**
 * Broadcasts a signed transaction to the Bitcoin network
 * Supports both mempool API and custom RPC nodes
 * @param txHex - Signed transaction hex
 * @param network - Bitcoin network (mainnet or testnet)
 * @param rpcConfig - Optional RPC configuration (if provided, uses RPC instead of mempool API)
 * @returns Transaction ID
 */
export async function broadcastTransaction(
  txHex: string,
  network: bitcoin.Network = bitcoin.networks.bitcoin,
  rpcConfig?: RPCConfig
): Promise<string> {
  // Use RPC if configured
  if (rpcConfig?.url) {
    return broadcastViaRPC(txHex, rpcConfig);
  }

  // Otherwise use mempool API (existing behavior)
  const isTestnet = network === bitcoin.networks.testnet;
  const baseUrl = isTestnet
    ? 'https://mempool.space/testnet/api'
    : 'https://mempool.space/api';

  const url = `${baseUrl}/tx`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        // 'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Type': 'text/plain',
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


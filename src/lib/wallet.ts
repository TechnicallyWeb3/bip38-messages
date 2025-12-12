import * as bip38 from 'bip38';
import * as bitcoin from 'bitcoinjs-lib';
import { ECPairFactory } from 'ecpair';
import * as ecc from 'tiny-secp256k1';
import type { UTXO } from './utxo-fetcher.js';

const ECPair = ECPairFactory(ecc);

export interface WalletInfo {
  address: string;
  publicKey: string;
  privateKey: string;
  privateKeyWIF: string;
  network: bitcoin.Network;
}

/**
 * Decrypts a BIP38 encrypted private key
 * @param encryptedKey - BIP38 encrypted key (starts with 6P)
 * @param passphrase - Passphrase to decrypt the key (optional for unencrypted keys)
 * @param network - Bitcoin network (mainnet or testnet)
 * @returns WalletInfo object containing address and keys
 */
export function decryptBIP38Key(
  encryptedKey: string,
  passphrase?: string,
  network: bitcoin.Network = bitcoin.networks.bitcoin
): WalletInfo {
  let privateKeyBuffer: Buffer;

  // Check if it's a BIP38 encrypted key
  if (encryptedKey.startsWith('6P')) {
    if (!passphrase) {
      throw new Error('Passphrase required for encrypted BIP38 keys');
    }

    // Decrypt the BIP38 key
    const decryptedKey = bip38.decrypt(encryptedKey, passphrase);
    privateKeyBuffer = decryptedKey.privateKey;
  } else {
    // Assume it's a WIF (Wallet Import Format) key
    try {
      const keyPair = ECPair.fromWIF(encryptedKey, network);
      privateKeyBuffer = keyPair.privateKey!;
    } catch (error) {
      throw new Error('Invalid private key format. Must be BIP38 (6P...) or WIF format');
    }
  }

  // Create key pair from decrypted private key
  const keyPair = ECPair.fromPrivateKey(privateKeyBuffer, { network });

  // Generate P2WPKH (Native SegWit) address - bc1q... format for Ballet cards
  const { address } = bitcoin.payments.p2wpkh({
    pubkey: keyPair.publicKey,
    network,
  });

  if (!address) {
    throw new Error('Failed to generate address');
  }

  return {
    address,
    publicKey: keyPair.publicKey.toString('hex'),
    privateKey: privateKeyBuffer.toString('hex'),
    privateKeyWIF: keyPair.toWIF(),
    network,
  };
}

/**
 * Creates a Bitcoin transaction with optional OP_RETURN message
 * @param fromWIF - Private key in WIF format
 * @param toAddress - Recipient address (optional - if not provided, creates data-only transaction)
 * @param amount - Amount in BTC (defaults to 0 for message-only transactions)
 * @param message - Optional message to embed in OP_RETURN
 * @param utxos - Array of UTXOs to spend (must be provided)
 * @param network - Bitcoin network
 * @param disableRbf - If true, disables RBF (Replace-By-Fee). Default: false (RBF enabled)
 * @returns Signed transaction hex
 */
export function createTransaction(
  fromWIF: string,
  toAddress: string | undefined,
  amount: number = 0,
  message?: string,
  utxos?: UTXO[],
  network: bitcoin.Network = bitcoin.networks.bitcoin,
  disableRbf: boolean = false
): string {
  const keyPair = ECPair.fromWIF(fromWIF, network);
  const { address: fromAddress } = bitcoin.payments.p2wpkh({
    pubkey: keyPair.publicKey,
    network,
  });

  if (!fromAddress) {
    throw new Error('Failed to generate from address');
  }

  // Create transaction builder
  const psbt = new bitcoin.Psbt({ network });

  // Validate that at least one of toAddress or message is provided
  if (!toAddress && !message) {
    throw new Error(
      'Either toAddress or message must be provided. Cannot create an empty transaction.'
    );
  }

  // Add inputs from UTXOs
  if (!utxos || utxos.length === 0) {
    throw new Error(
      'No UTXOs provided. You need to provide unspent transaction outputs to create a transaction.'
    );
  }

  // RBF (Replace-By-Fee) implementation per BIP 125
  // RBF is enabled by default (sequence = 0xFFFFFFFD)
  // Sequence values:
  //   - 0xFFFFFFFF = Final (RBF disabled)
  //   - 0xFFFFFFFE = RBF enabled (0xFFFFFFFF - 1)
  //   - 0xFFFFFFFD = RBF enabled (0xFFFFFFFF - 2, commonly used)
  // Both 0xFFFFFFFE and 0xFFFFFFFD signal RBF capability
  // Set to 0xFFFFFFFF to disable RBF
  // 
  // NOTE: For future enhancement, consider using @mempool/mempool.js package
  // for better transaction analysis and RBF verification. However, this requires
  // ensuring transactions are built correctly first (which we're doing here).
  const sequence = disableRbf ? 0xFFFFFFFF : 0xFFFFFFFD;

  // Add inputs with RBF sequence number
  // Each input must have sequence < 0xFFFFFFFF to enable RBF (BIP 125)
  // The sequence value is applied to all inputs uniformly
  let totalInput = 0;
  for (const utxo of utxos) {
    psbt.addInput({
      hash: utxo.txid,
      index: utxo.vout,
      sequence, // RBF sequence (0xFFFFFFFD) or final (0xFFFFFFFF)
      witnessUtxo: {
        script: bitcoin.payments.p2wpkh({ pubkey: keyPair.publicKey, network })
          .output!,
        value: utxo.value,
      },
    });
    totalInput += utxo.value;
  }

  // Convert BTC to satoshis
  const amountSatoshis = Math.floor(amount * 100000000);
  const DUST_LIMIT = 546;

  // Add output to recipient (if provided)
  // When toAddress is provided, always send at least dust (546 sats) so the recipient sees the transaction
  // When toAddress is not provided, create a data-only transaction (just OP_RETURN + change)
  let recipientAmount = 0;
  if (toAddress) {
    recipientAmount = amountSatoshis > 0 ? amountSatoshis : DUST_LIMIT;
    psbt.addOutput({
      address: toAddress,
      value: recipientAmount,
    });
  }

  // Calculate OP_RETURN output size for fee estimation (before adding it)
  let opReturnSize = 0;
  if (message) {
    const data = Buffer.from(message, 'utf8');
    const dataSize = data.length;
    
    // Calculate OP_RETURN script size:
    // - OP_RETURN opcode: 1 byte
    // - Push opcode overhead: 1-5 bytes depending on data size
    //   - 1-75 bytes: 1 byte (direct push)
    //   - 76-255 bytes: 2 bytes (OP_PUSHDATA1 + 1 byte length)
    //   - 256-65535 bytes: 3 bytes (OP_PUSHDATA2 + 2 byte length)
    //   - 65536+ bytes: 5 bytes (OP_PUSHDATA4 + 4 byte length)
    let pushOverhead = 1; // Default: direct push (1-75 bytes)
    if (dataSize > 75 && dataSize <= 255) {
      pushOverhead = 2; // OP_PUSHDATA1 + 1 byte length
    } else if (dataSize > 255 && dataSize <= 65535) {
      pushOverhead = 3; // OP_PUSHDATA2 + 2 byte length
    } else if (dataSize > 65535) {
      pushOverhead = 5; // OP_PUSHDATA4 + 4 byte length
    }
    
    const scriptSize = 1 + pushOverhead + dataSize; // OP_RETURN + push overhead + data
    
    // Output structure: 8 bytes (value) + varint(script length) + script
    // Varint encoding: 1 byte for scripts up to 252 bytes, more for larger scripts
    const scriptLengthVarint = scriptSize <= 252 ? 1 : (scriptSize <= 65535 ? 3 : 5);
    
    opReturnSize = 8 + scriptLengthVarint + scriptSize;
    
    // Now add the OP_RETURN output to the transaction
    const embed = bitcoin.payments.embed({ data: [data] });
    psbt.addOutput({
      script: embed.output!,
      value: 0,
    });
  }

  // Calculate fee (simple fee estimation: 1 sat/vbyte * estimated size)
  // Rough estimate: 180 bytes per input + 34 bytes per output + 10 bytes overhead
  const recipientOutputSize = toAddress ? 34 : 0; // Only count recipient output if address provided
  const estimatedSize =
    10 + utxos.length * 180 + recipientOutputSize + opReturnSize; // Account for outputs actually created
  const fee = estimatedSize; // 1 sat/vbyte

  // Add change output
  const change = totalInput - recipientAmount - fee;
  if (change > 546) {
    // dust limit
    psbt.addOutput({
      address: fromAddress,
      value: change,
    });
  }

  // Sign all inputs
  for (let i = 0; i < utxos.length; i++) {
    psbt.signInput(i, keyPair);
  }

  // Finalize and extract transaction
  // NOTE: The sequence numbers set above are preserved through finalization
  // Verify RBF status by checking transaction inputs after extraction:
  //   tx.ins[i].sequence < 0xFFFFFFFF means RBF is enabled
  psbt.finalizeAllInputs();
  const tx = psbt.extractTransaction();

  // Verify RBF sequence is preserved (for debugging)
  // Uncomment to verify RBF is properly set:
  // const hasRbf = tx.ins.some(input => input.sequence < 0xFFFFFFFF);
  // if (!disableRbf && !hasRbf) {
  //   console.warn('Warning: RBF sequence not found in transaction inputs');
  // }

  return tx.toHex();
}

/**
 * Validates a Bitcoin address
 * @param address - Bitcoin address to validate
 * @param network - Bitcoin network
 * @returns true if valid, false otherwise
 */
export function validateAddress(
  address: string,
  network: bitcoin.Network = bitcoin.networks.bitcoin
): boolean {
  try {
    bitcoin.address.toOutputScript(address, network);
    return true;
  } catch {
    return false;
  }
}


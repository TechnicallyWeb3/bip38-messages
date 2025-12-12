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
 * @param toAddress - Recipient address
 * @param amount - Amount in BTC (defaults to 0 for message-only transactions)
 * @param message - Optional message to embed in OP_RETURN
 * @param utxos - Array of UTXOs to spend (must be provided)
 * @param network - Bitcoin network
 * @param disableRbf - If true, disables RBF (Replace-By-Fee). Default: false (RBF enabled)
 * @returns Signed transaction hex
 */
export function createTransaction(
  fromWIF: string,
  toAddress: string,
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

  // Add inputs from UTXOs
  if (!utxos || utxos.length === 0) {
    throw new Error(
      'No UTXOs provided. You need to provide unspent transaction outputs to create a transaction.'
    );
  }

  // RBF is enabled by default (sequence = 0xFFFFFFFE)
  // Set to 0xFFFFFFFF to disable RBF
  const sequence = disableRbf ? 0xFFFFFFFF : 0xFFFFFFFE;

  let totalInput = 0;
  for (const utxo of utxos) {
    psbt.addInput({
      hash: utxo.txid,
      index: utxo.vout,
      sequence,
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

  // Add output to recipient
  // Always send at least dust (546 sats) so the recipient sees the transaction
  const DUST_LIMIT = 546;
  const recipientAmount = amountSatoshis > 0 ? amountSatoshis : DUST_LIMIT;
  
  psbt.addOutput({
    address: toAddress,
    value: recipientAmount,
  });

  // Add OP_RETURN output if message is provided
  if (message) {
    const data = Buffer.from(message, 'utf8');
    const embed = bitcoin.payments.embed({ data: [data] });
    psbt.addOutput({
      script: embed.output!,
      value: 0,
    });
  }

  // Calculate fee (simple fee estimation: 1 sat/vbyte * estimated size)
  // Rough estimate: 180 bytes per input + 34 bytes per output + 10 bytes overhead
  const estimatedSize =
    10 + utxos.length * 180 + 34 + (message ? 50 : 0); // Always account for recipient output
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
  psbt.finalizeAllInputs();
  const tx = psbt.extractTransaction();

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


import AsyncStorage from '@react-native-async-storage/async-storage';
import { sha256 } from '@noble/hashes/sha2.js';
import { getAiChallenge, setBaseUrl } from '@workspace/api-client-react';

const domain = process.env.EXPO_PUBLIC_DOMAIN;
setBaseUrl(domain ? `https://${domain}` : null);
const CLIENT_TOKEN_KEY = 'ai_verification_client_token';

/** Runs in bounded batches so proof-of-work never blocks native interactions. */
export async function getAiVerificationHeaders(): Promise<Record<string, string>> {
  const clientToken = await AsyncStorage.getItem(CLIENT_TOKEN_KEY);
  const challenge = await getAiChallenge({
    headers: clientToken ? { 'x-ai-client-token': clientToken } : {},
  });
  if (
    !/^[a-f0-9]{32}$/.test(challenge.challengeId) ||
    !Number.isInteger(challenge.difficulty) ||
    challenge.difficulty < 1 ||
    challenge.difficulty > 20
  ) {
    throw new Error('Invalid AI verification challenge.');
  }
  await AsyncStorage.setItem(CLIENT_TOKEN_KEY, challenge.clientToken);
  const deadline = Math.min(challenge.expiresAt, Date.now() + 90_000);
  for (let nonce = 0; nonce < 5_000_000; nonce++) {
    if (nonce % 256 === 0) {
      if (Date.now() >= deadline) break;
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
    const input = `${challenge.challengeId}:${nonce}`;
    // The proof input is ASCII. Avoid depending on TextEncoder in native runtimes.
    const bytes = Uint8Array.from(input, (char) => char.charCodeAt(0));
    const hash = sha256(bytes);
    let zeroBits = 0;
    for (const byte of hash) {
      if (byte === 0) zeroBits += 8;
      else {
        zeroBits += Math.clz32(byte) - 24;
        break;
      }
    }
    if (zeroBits >= challenge.difficulty) {
      return {
        'x-ai-challenge': challenge.challengeToken,
        'x-ai-nonce': String(nonce),
      };
    }
  }
  throw new Error('AI verification timed out. Please try again.');
}

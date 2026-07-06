import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

import type { PasswordHasher } from "../../application/services/PasswordHasher.js";

const scryptAsync = promisify(scrypt);

const KEY_LENGTH = 64;

/**
 * Password hasher based on Node's built-in scrypt (a memory-hard KDF).
 * Stores each hash as `salt:derivedKey` in hex, so no external dependency
 * is required and comparisons are constant-time.
 */
export class ScryptPasswordHasher implements PasswordHasher {
  public async hash(value: string): Promise<string> {
    const salt = randomBytes(16).toString("hex");
    const derivedKey = (await scryptAsync(value, salt, KEY_LENGTH)) as Buffer;

    return `${salt}:${derivedKey.toString("hex")}`;
  }

  public async compare(value: string, hash: string): Promise<boolean> {
    const [salt, storedKey] = hash.split(":");

    if (!salt || !storedKey) {
      return false;
    }

    const storedBuffer = Buffer.from(storedKey, "hex");
    const derivedKey = (await scryptAsync(value, salt, storedBuffer.length)) as Buffer;

    return (
      storedBuffer.length === derivedKey.length && timingSafeEqual(storedBuffer, derivedKey)
    );
  }
}

import { Injectable } from '@nestjs/common';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class TwoFactorAuthService {
  constructor(private readonly database: DatabaseService) {}

  /**
   * Generate a new 2FA secret for a user
   */
  async generateSecret(userId: string): Promise<{
    secret: string;
    otpauthUrl: string;
    qrCode: string;
  }> {
    // Generate a new secret
    const secret = speakeasy.generateSecret({
      name: `NovaStack:${userId}`,
      length: 20,
    });

    // Generate QR code as data URL
    const qrCode = await QRCode.toDataURL(secret.otpauth_url as string);

    // Store the secret temporarily (not enabled yet)
    await this.database.query(
      `UPDATE users SET two_factor_secret = $1 WHERE id = $2`,
      [secret.base32, userId],
    );

    return {
      secret: secret.base32,
      otpauthUrl: secret.otpauth_url as string,
      qrCode,
    };
  }

  /**
   * Verify a TOTP code and enable 2FA
   */
  async verifyAndEnable(
    userId: string,
    token: string,
  ): Promise<{ success: boolean }> {
    // Get the stored secret
    const result = await this.database.query(
      `SELECT two_factor_secret FROM users WHERE id = $1`,
      [userId],
    );

    if (result.rows.length === 0 || !result.rows[0].two_factor_secret) {
      return { success: false };
    }

    const secret = result.rows[0].two_factor_secret;

    // Verify the token
    const verified = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window: 1, // Allow 1 step tolerance
    });

    if (verified) {
      // Generate backup codes
      const backupCodes = this.generateBackupCodes();

      // Enable 2FA and store backup codes
      await this.database.query(
        `UPDATE users SET 
          two_factor_enabled = true,
          two_factor_backup_codes = $1
        WHERE id = $2`,
        [JSON.stringify(backupCodes), userId],
      );

      return { success: true };
    }

    return { success: false };
  }

  /**
   * Disable 2FA for a user
   */
  async disable(userId: string, token: string): Promise<{ success: boolean }> {
    // Get the stored secret
    const result = await this.database.query(
      `SELECT two_factor_secret FROM users WHERE id = $1 AND two_factor_enabled = true`,
      [userId],
    );

    if (result.rows.length === 0 || !result.rows[0].two_factor_secret) {
      return { success: false };
    }

    const secret = result.rows[0].two_factor_secret;

    // Verify the token
    const verified = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window: 1,
    });

    if (verified) {
      // Disable 2FA
      await this.database.query(
        `UPDATE users SET 
          two_factor_enabled = false,
          two_factor_secret = NULL,
          two_factor_backup_codes = NULL
        WHERE id = $1`,
        [userId],
      );

      return { success: true };
    }

    return { success: false };
  }

  /**
   * Verify a token (for login)
   */
  async verifyToken(
    userId: string,
    token: string,
  ): Promise<{ valid: boolean; backupCode?: boolean }> {
    // Get user 2FA settings
    const result = await this.database.query(
      `SELECT two_factor_secret, two_factor_enabled, two_factor_backup_codes 
       FROM users WHERE id = $1`,
      [userId],
    );

    if (result.rows.length === 0) {
      return { valid: false };
    }

    const user = result.rows[0];

    if (!user.two_factor_enabled) {
      return { valid: true }; // 2FA not enabled
    }

    // Check if it's a backup code
    if (user.two_factor_backup_codes) {
      const backupCodes = JSON.parse(user.two_factor_backup_codes);
      if (backupCodes.includes(token)) {
        // Remove used backup code
        const updatedCodes = backupCodes.filter((code: string) => code !== token);
        await this.database.query(
          `UPDATE users SET two_factor_backup_codes = $1 WHERE id = $2`,
          [JSON.stringify(updatedCodes), userId],
        );
        return { valid: true, backupCode: true };
      }
    }

    // Verify TOTP
    if (!user.two_factor_secret) {
      return { valid: false };
    }

    const verified = speakeasy.totp.verify({
      secret: user.two_factor_secret,
      encoding: 'base32',
      token,
      window: 1,
    });

    return { valid: verified };
  }

  /**
   * Generate backup codes
   */
  private generateBackupCodes(): string[] {
    const codes: string[] = [];
    for (let i = 0; i < 10; i++) {
      // Generate 8-character alphanumeric codes
      const code = Math.random().toString(36).substring(2, 10).toUpperCase();
      codes.push(code);
    }
    return codes;
  }

  /**
   * Get backup codes (for display to user)
   */
  async getBackupCodes(userId: string): Promise<string[] | null> {
    const result = await this.database.query(
      `SELECT two_factor_backup_codes FROM users WHERE id = $1 AND two_factor_enabled = true`,
      [userId],
    );

    if (result.rows.length === 0) {
      return null;
    }

    // Generate new backup codes (current ones were shown only once)
    const newCodes = this.generateBackupCodes();

    await this.database.query(
      `UPDATE users SET two_factor_backup_codes = $1 WHERE id = $2`,
      [JSON.stringify(newCodes), userId],
    );

    return newCodes;
  }

  /**
   * Regenerate backup codes
   */
  async regenerateBackupCodes(userId: string): Promise<string[] | null> {
    // Verify user has 2FA enabled
    const result = await this.database.query(
      `SELECT two_factor_enabled FROM users WHERE id = $1`,
      [userId],
    );

    if (result.rows.length === 0 || !result.rows[0].two_factor_enabled) {
      return null;
    }

    const newCodes = this.generateBackupCodes();

    await this.database.query(
      `UPDATE users SET two_factor_backup_codes = $1 WHERE id = $2`,
      [JSON.stringify(newCodes), userId],
    );

    return newCodes;
  }
}
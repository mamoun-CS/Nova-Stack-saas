import { Controller, Post, Get, Body, UseGuards, Req } from '@nestjs/common';
import { TwoFactorAuthService } from './two-factor-auth.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('auth/2fa')
@UseGuards(JwtAuthGuard)
export class TwoFactorAuthController {
  constructor(private readonly twoFactorAuthService: TwoFactorAuthService) {}

  /**
   * Generate 2FA secret and QR code
   * POST /api/auth/2fa/generate
   */
  @Post('generate')
  async generate(@Req() req: any) {
    const userId = req.user.id;
    const data = await this.twoFactorAuthService.generateSecret(userId);
    return data;
  }

  /**
   * Enable 2FA with verification
   * POST /api/auth/2fa/enable
   */
  @Post('enable')
  async enable(@Req() req: any, @Body() body: { token: string }) {
    const userId = req.user.id;
    const result = await this.twoFactorAuthService.verifyAndEnable(userId, body.token);
    return result;
  }

  /**
   * Disable 2FA
   * POST /api/auth/2fa/disable
   */
  @Post('disable')
  async disable(@Req() req: any, @Body() body: { token: string }) {
    const userId = req.user.id;
    const result = await this.twoFactorAuthService.disable(userId, body.token);
    return result;
  }

  /**
   * Verify 2FA token (for login flow)
   * POST /api/auth/2fa/verify
   */
  @Post('verify')
  async verify(@Req() req: any, @Body() body: { token: string }) {
    const userId = req.user.id;
    const result = await this.twoFactorAuthService.verifyToken(userId, body.token);
    return result;
  }

  /**
   * Get backup codes
   * POST /api/auth/2fa/backup-codes
   */
  @Post('backup-codes')
  async getBackupCodes(@Req() req: any) {
    const userId = req.user.id;
    const codes = await this.twoFactorAuthService.getBackupCodes(userId);
    return { backupCodes: codes };
  }

  /**
   * Regenerate backup codes
   * POST /api/auth/2fa/regenerate-backup-codes
   */
  @Post('regenerate-backup-codes')
  async regenerateBackupCodes(@Req() req: any) {
    const userId = req.user.id;
    const codes = await this.twoFactorAuthService.regenerateBackupCodes(userId);
    return { backupCodes: codes };
  }
}
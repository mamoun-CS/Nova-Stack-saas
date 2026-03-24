import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../database/database.service';
import { EmailService } from '../email/email.service';
import { RegisterDto, LoginDto, RefreshTokenDto, RefreshTokenResponseDto, ForgotPasswordDto, ResetPasswordDto } from './dto/auth.dto';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

// Token expiration times
const ACCESS_TOKEN_EXPIRY = '7d'; // 7 days
const REFRESH_TOKEN_EXPIRY_DAYS = 30; // 30 days

@Injectable()
export class AuthService {
  constructor(
    private readonly database: DatabaseService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.database.findUserByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email already in use');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.database.createUser(dto.email, passwordHash, dto.name);

    // Generate tokens for the new user
    const tokens = await this.generateTokens(user.id, user.email, user.role);
    
    const { password_hash, ...safeUser } = user;
    return { 
      user: safeUser, 
      ...tokens 
    };
  }

  async login(dto: LoginDto) {
    console.log('[AuthService] Login attempt for:', dto.email);
    console.log('[AuthService] Received password length:', dto.password?.length);
    
    const user = await this.database.findUserByEmail(dto.email);
    if (!user) {
      console.log('[AuthService] User not found for email:', dto.email);
      throw new UnauthorizedException('Invalid credentials');
    }

    console.log('[AuthService] Found user:', user.email);
    console.log('[AuthService] Stored hash:', user.password_hash);
    console.log('[AuthService] Hash length:', user.password_hash?.length);
    
    const valid = await bcrypt.compare(dto.password, user.password_hash);
    console.log('[AuthService] bcrypt.compare result:', valid);
    
    if (!valid) {
      console.log('[AuthService] Password validation failed');
      throw new UnauthorizedException('Invalid credentials');
    }

    // Generate tokens
    const tokens = await this.generateTokens(user.id, user.email, user.role);
    
    const { password_hash, ...safeUser } = user;
    return { 
      user: safeUser, 
      ...tokens 
    };
  }

  /**
   * Refresh access token using a valid refresh token
   * Implements token rotation for security
   */
  async refreshToken(dto: RefreshTokenDto): Promise<RefreshTokenResponseDto> {
    // Find the valid refresh token
    const storedToken = await this.database.findValidRefreshToken(dto.refreshToken);
    
    if (!storedToken) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Get the user associated with this token
    const user = await this.database.findUserById(storedToken.user_id);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Revoke the old refresh token (token rotation)
    await this.database.revokeRefreshToken(dto.refreshToken);

    // Generate new tokens
    const tokens = await this.generateTokens(user.id, user.email, user.role);

    const { password_hash, ...safeUser } = user;
    return {
      accessToken: tokens.token,
      refreshToken: tokens.refreshToken,
      user: {
        id: safeUser.id,
        email: safeUser.email,
        role: safeUser.role,
      },
    };
  }

  /**
   * Logout - revoke all refresh tokens for the user
   */
  async logout(userId: string, refreshToken?: string): Promise<{ message: string }> {
    if (refreshToken) {
      // Revoke specific token (if provided)
      await this.database.revokeRefreshToken(refreshToken);
    } else {
      // Revoke all tokens for this user (complete logout)
      await this.database.revokeAllUserRefreshTokens(userId);
    }
    
    return { message: 'Logged out successfully' };
  }

  async validateUser(userId: string) {
    console.log('[AuthService] validateUser() called with userId:', userId);
    const user = await this.database.findUserById(userId);
    console.log('[AuthService] findUserById() result:', user ? `Found user: ${user.email}` : 'User NOT found');
    return user;
  }

  async findByEmail(email: string) {
    return this.database.findUserByEmail(email);
  }

  /**
   * Generate both access and refresh tokens
   * Access token is short-lived, refresh token is longer-lived
   */
  private async generateTokens(userId: string, email: string, role: string) {
    // Generate access token
    const accessToken = this.jwtService.sign(
      { sub: userId, email, role },
      {
        expiresIn: ACCESS_TOKEN_EXPIRY,
      }
    );

    // Generate refresh token (simple random string, not JWT)
    const refreshToken = randomUUID();
    
    // Calculate expiration (30 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

    // Store refresh token in database
    await this.database.createRefreshToken(userId, refreshToken, expiresAt);

    return {
      token: accessToken,
      refreshToken,
    };
  }

  private signToken(userId: string, email: string, role: string): string {
    const payload = { sub: userId, email, role };
    console.log('[AuthService] Signing token with payload:', payload);
    const token = this.jwtService.sign(payload);
    console.log('[AuthService] Token signed, length:', token.length);
    console.log('[AuthService] Token preview:', token.substring(0, 50) + '...');
    return token;
  }

  // ==================== Email Verification Methods ====================

  /**
   * Send email verification email to a user
   */
  async sendVerificationEmail(userId: string, email: string, name: string): Promise<boolean> {
    // Generate a unique verification token
    const token = randomUUID();
    
    // Store the token in database (expires in 24 hours)
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);
    
    await this.database.createEmailVerification(userId, token);
    
    // Send verification email
    return this.emailService.sendVerificationEmail(email, name || 'User', token);
  }

  /**
   * Verify email with token
   */
  async verifyEmail(token: string): Promise<{ message: string }> {
    // Find valid verification token
    const verification = await this.database.findValidEmailVerification(token);
    
    if (!verification) {
      throw new UnauthorizedException('Invalid or expired verification token');
    }
    
    // Mark token as used
    await this.database.markEmailVerificationUsed(verification.id);
    
    // Mark user's email as verified
    await this.database.markUserEmailVerified(verification.user_id);
    
    return { message: 'Email verified successfully' };
  }

  /**
   * Resend verification email
   */
  async resendVerification(email: string): Promise<{ message: string }> {
    const user = await this.database.findUserByEmail(email);
    
    if (!user) {
      // Don't reveal if user exists
      return { message: 'If the email exists, a verification link has been sent' };
    }
    
    // Check if already verified
    const userWithStatus = await this.database.findUserWithVerificationStatus(user.id);
    if (userWithStatus?.email_verified) {
      return { message: 'Email is already verified' };
    }
    
    // Check for existing valid token
    const existingToken = await this.database.findActiveEmailVerification(user.id);
    
    if (existingToken) {
      // Check if we should rate limit (less than 5 minutes since last email)
      const lastSent = new Date(existingToken.created_at);
      const now = new Date();
      const minutesSinceLastEmail = (now.getTime() - lastSent.getTime()) / 1000 / 60;
      
      if (minutesSinceLastEmail < 5) {
        return { message: 'Please wait a few minutes before requesting another verification email' };
      }
    }
    
    // Send new verification email
    await this.sendVerificationEmail(user.id, user.email, user.name);
    
    return { message: 'Verification email sent' };
  }

  // ==================== Password Reset Methods ====================

  /**
   * Request password reset
   */
  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const user = await this.database.findUserByEmail(dto.email);
    
    if (!user) {
      // Don't reveal if user exists
      return { message: 'If the email exists, a password reset link has been sent' };
    }
    
    // Generate reset token
    const token = randomUUID();
    
    // Store the token in database (expires in 1 hour)
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1);
    
    await this.database.createPasswordReset(user.id, token);
    
    // Send password reset email
    await this.emailService.sendPasswordResetEmail(user.email, user.name || 'User', token);
    
    return { message: 'If the email exists, a password reset link has been sent' };
  }

  /**
   * Reset password with token
   */
  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    // Find valid reset token
    const reset = await this.database.findValidPasswordReset(dto.token);
    
    if (!reset) {
      throw new UnauthorizedException('Invalid or expired reset token');
    }
    
    // Hash new password
    const passwordHash = await bcrypt.hash(dto.newPassword, 12);
    
    // Update user password
    await this.database.updateUserPassword(reset.user_id, passwordHash);
    
    // Mark token as used
    await this.database.markPasswordResetUsed(reset.id);
    
    // Get user for security alert email
    const user = await this.database.findUserById(reset.user_id);
    if (user) {
      // Send security alert
      await this.emailService.sendSecurityAlert(
        user.email, 
        user.name || 'User', 
        'Your password has been reset. If you did not do this, please contact support immediately.'
      );
    }
    
    return { message: 'Password reset successfully' };
  }
}

import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../auth.service';
import { DatabaseService } from '../../database/database.service';
import { EmailService } from '../../email/email.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  let database: jest.Mocked<DatabaseService>;
  let jwtService: jest.Mocked<JwtService>;
  let emailService: jest.Mocked<EmailService>;

  const mockUser = {
    id: 'user-uuid-123',
    email: 'test@example.com',
    name: 'Test User',
    password_hash: 'hashed_password',
    role: 'user',
    avatar: null,
    email_verified: true,
    created_at: new Date(),
    updated_at: new Date(),
  };

  beforeEach(async () => {
    const mockDatabase = {
      findUserByEmail: jest.fn(),
      findUserById: jest.fn(),
      createUser: jest.fn(),
      createRefreshToken: jest.fn(),
      findValidRefreshToken: jest.fn(),
      revokeRefreshToken: jest.fn(),
      revokeAllUserRefreshTokens: jest.fn(),
      createEmailVerification: jest.fn(),
      findValidEmailVerification: jest.fn(),
      markEmailVerificationUsed: jest.fn(),
      markUserEmailVerified: jest.fn(),
      findUserWithVerificationStatus: jest.fn(),
      findActiveEmailVerification: jest.fn(),
      createPasswordReset: jest.fn(),
      findValidPasswordReset: jest.fn(),
      updateUserPassword: jest.fn(),
      markPasswordResetUsed: jest.fn(),
    };

    const mockJwtService = {
      sign: jest.fn().mockReturnValue('mock-jwt-token'),
    };

    const mockEmailService = {
      sendVerificationEmail: jest.fn().mockResolvedValue(true),
      sendPasswordResetEmail: jest.fn().mockResolvedValue(true),
      sendSecurityAlert: jest.fn().mockResolvedValue(true),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: DatabaseService, useValue: mockDatabase },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: { get: jest.fn((key: string) => 'test') } },
        { provide: EmailService, useValue: mockEmailService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    database = module.get(DatabaseService);
    jwtService = module.get(JwtService);
    emailService = module.get(EmailService);
  });

  describe('register', () => {
    it('should throw ConflictException if email already exists', async () => {
      database.findUserByEmail.mockResolvedValue(mockUser);

      await expect(
        service.register({
          email: 'test@example.com',
          password: 'Test@123456',
          name: 'Test User',
        }),
      ).rejects.toThrow(ConflictException);

      expect(database.findUserByEmail).toHaveBeenCalledWith('test@example.com');
    });

    it('should create user and return tokens on successful registration', async () => {
      database.findUserByEmail.mockResolvedValue(null);
      database.createUser.mockResolvedValue({
        ...mockUser,
        password_hash: await bcrypt.hash('Test@123456', 12),
      });
      database.createRefreshToken.mockResolvedValue({});

      const result = await service.register({
        email: 'new@example.com',
        password: 'Test@123456',
        name: 'New User',
      });

      expect(result.user).toBeDefined();
      expect(result.token).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(database.createUser).toHaveBeenCalled();
      expect(database.createRefreshToken).toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should throw UnauthorizedException if user not found', async () => {
      database.findUserByEmail.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'nonexistent@example.com',
          password: 'Test@123456',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if password is invalid', async () => {
      database.findUserByEmail.mockResolvedValue(mockUser);

      await expect(
        service.login({
          email: 'test@example.com',
          password: 'wrong_password',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should return user and tokens on successful login', async () => {
      const hashedPassword = await bcrypt.hash('Test@123456', 12);
      database.findUserByEmail.mockResolvedValue({
        ...mockUser,
        password_hash: hashedPassword,
      });
      database.createRefreshToken.mockResolvedValue({});

      const result = await service.login({
        email: 'test@example.com',
        password: 'Test@123456',
      });

      expect(result.user).toBeDefined();
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
    });
  });

  describe('validateUser', () => {
    it('should return user if found', async () => {
      database.findUserById.mockResolvedValue(mockUser);

      const result = await service.validateUser('user-uuid-123');

      expect(result).toEqual(mockUser);
      expect(database.findUserById).toHaveBeenCalledWith('user-uuid-123');
    });

    it('should return null if user not found', async () => {
      database.findUserById.mockResolvedValue(null);

      const result = await service.validateUser('nonexistent-uuid');

      expect(result).toBeNull();
    });
  });

  describe('refreshToken', () => {
    it('should throw UnauthorizedException if refresh token is invalid', async () => {
      database.findValidRefreshToken.mockResolvedValue(null);

      await expect(
        service.refreshToken({ refreshToken: 'invalid-token' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if user not found', async () => {
      database.findValidRefreshToken.mockResolvedValue({
        id: 'token-id',
        user_id: 'user-uuid-123',
        token: 'valid-token',
        expires_at: new Date(Date.now() + 86400000),
        created_at: new Date(),
        revoked: false,
      });
      database.findUserById.mockResolvedValue(null);

      await expect(
        service.refreshToken({ refreshToken: 'valid-token' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should return new tokens on successful refresh', async () => {
      database.findValidRefreshToken.mockResolvedValue({
        id: 'token-id',
        user_id: 'user-uuid-123',
        token: 'valid-token',
        expires_at: new Date(Date.now() + 86400000),
        created_at: new Date(),
        revoked: false,
      });
      database.findUserById.mockResolvedValue(mockUser);
      database.revokeRefreshToken.mockResolvedValue({});
      database.createRefreshToken.mockResolvedValue({});

      const result = await service.refreshToken({ refreshToken: 'valid-token' });

      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.user).toBeDefined();
      expect(database.revokeRefreshToken).toHaveBeenCalled();
    });
  });

  describe('logout', () => {
    it('should revoke specific refresh token when provided', async () => {
      database.revokeRefreshToken.mockResolvedValue({});

      const result = await service.logout('user-uuid-123', 'token-to-revoke');

      expect(result.message).toBe('Logged out successfully');
      expect(database.revokeRefreshToken).toHaveBeenCalledWith('token-to-revoke');
    });

    it('should revoke all user tokens when no token provided', async () => {
      database.revokeAllUserRefreshTokens.mockResolvedValue([]);

      const result = await service.logout('user-uuid-123');

      expect(result.message).toBe('Logged out successfully');
      expect(database.revokeAllUserRefreshTokens).toHaveBeenCalledWith('user-uuid-123');
    });
  });

  describe('forgotPassword', () => {
    it('should return generic message if user not found (security)', async () => {
      database.findUserByEmail.mockResolvedValue(null);

      const result = await service.forgotPassword({ email: 'nonexistent@example.com' });

      expect(result.message).toBe('If the email exists, a password reset link has been sent');
      expect(database.createPasswordReset).not.toHaveBeenCalled();
    });

    it('should create password reset token and send email if user exists', async () => {
      database.findUserByEmail.mockResolvedValue(mockUser);
      database.createPasswordReset.mockResolvedValue({});

      const result = await service.forgotPassword({ email: 'test@example.com' });

      expect(result.message).toBe('If the email exists, a password reset link has been sent');
      expect(database.createPasswordReset).toHaveBeenCalled();
      expect(emailService.sendPasswordResetEmail).toHaveBeenCalled();
    });
  });
});

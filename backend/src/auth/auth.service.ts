import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../database/database.service';
import { RegisterDto, LoginDto } from './dto/auth.dto';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private readonly database: DatabaseService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.database.findUserByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email already in use');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.database.createUser(dto.email, passwordHash, dto.name);

    const token = this.signToken(user.id, user.email, user.role);
    return { user, token };
  }

  async login(dto: LoginDto) {
    const user = await this.database.findUserByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(dto.password, user.password_hash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const token = this.signToken(user.id, user.email, user.role);
    
    const { password_hash, ...safeUser } = user;
    return { user: safeUser, token };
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

  private signToken(userId: string, email: string, role: string): string {
    const payload = { sub: userId, email, role };
    console.log('[AuthService] Signing token with payload:', payload);
    const token = this.jwtService.sign(payload);
    console.log('[AuthService] Token signed, length:', token.length);
    console.log('[AuthService] Token preview:', token.substring(0, 50) + '...');
    return token;
  }
}

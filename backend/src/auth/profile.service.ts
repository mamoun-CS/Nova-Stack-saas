import { Injectable, UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { UpdateProfileDto, UpdatePasswordDto } from './dto/profile.dto';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class ProfileService {
  constructor(private readonly database: DatabaseService) {}

  async getProfile(userId: string) {
    const user = await this.database.findUserById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const { password_hash, ...safeUser } = user;
    return safeUser;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    // Check if email is being changed and if it's already in use
    if (dto.email) {
      const existingUser = await this.database.findUserByEmail(dto.email);
      if (existingUser && existingUser.id !== userId) {
        throw new ConflictException('Email already in use');
      }
    }

    const updatedUser = await this.database.updateUser(userId, {
      name: dto.name,
      email: dto.email,
      phone: dto.phone,
    });

    const { password_hash, ...safeUser } = updatedUser;
    return safeUser;
  }

  async updatePassword(userId: string, dto: UpdatePasswordDto) {
    // Verify current password
    const storedHash = await this.database.verifyUserPassword(userId);
    if (!storedHash) {
      throw new UnauthorizedException('User not found');
    }

    const isValid = await bcrypt.compare(dto.currentPassword, storedHash);
    if (!isValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    // Hash new password
    const newHash = await bcrypt.hash(dto.newPassword, 12);
    
    await this.database.updateUserPassword(userId, newHash);
    
    return { message: 'Password updated successfully' };
  }

  async updateAvatar(userId: string, avatarUrl: string) {
    // Validate URL format
    if (avatarUrl && !this.isValidUrl(avatarUrl)) {
      throw new BadRequestException('Invalid avatar URL format');
    }

    const updatedUser = await this.database.updateUser(userId, {
      avatar_url: avatarUrl,
    });

    const { password_hash, ...safeUser } = updatedUser;
    return safeUser;
  }

  private isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }
}
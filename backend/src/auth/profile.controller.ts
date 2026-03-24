import { Controller, Get, Patch, Body, UseGuards, Req, Logger, UnauthorizedException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ProfileService } from './profile.service';
import { UpdateProfileDto, UpdatePasswordDto } from './dto/profile.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RateLimitGuard } from './guards/rate-limit.guard';
import { CurrentUser } from './decorators/current-user.decorator';

const logger = new Logger('ProfileController');

@ApiTags('profile')
@Controller('profile')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @ApiOperation({ summary: 'Get current user profile' })
  @Get()
  getProfile(@Req() req: any, @CurrentUser() user: any) {
    logger.log('[getProfile] Request received');
    logger.log('[getProfile] req.user:', req.user);
    logger.log('[getProfile] @CurrentUser() user:', user);
    
    if (!user || !user.id) {
      logger.error('[getProfile] No user or id in CurrentUser decorator!');
      throw new UnauthorizedException('Invalid user data');
    }
    
    logger.log('[getProfile] Calling profileService.getProfile with userId:', user.id);
    return this.profileService.getProfile(user.id);
  }

  @ApiOperation({ summary: 'Update user profile' })
  @Patch()
  updateProfile(
    @CurrentUser() user: any,
    @Body() dto: UpdateProfileDto,
  ) {
    if (!user || !user.id) {
      throw new UnauthorizedException('Invalid user data');
    }
    return this.profileService.updateProfile(user.id, dto);
  }

  @ApiOperation({ summary: 'Update user password' })
  @Patch('password')
  @UseGuards(RateLimitGuard)
  updatePassword(
    @CurrentUser() user: any,
    @Body() dto: UpdatePasswordDto,
  ) {
    if (!user || !user.id) {
      throw new UnauthorizedException('Invalid user data');
    }
    return this.profileService.updatePassword(user.id, dto);
  }

  @ApiOperation({ summary: 'Update user avatar' })
  @Patch('avatar')
  updateAvatar(
    @CurrentUser() user: any,
    @Body('avatarUrl') avatarUrl: string,
  ) {
    if (!user || !user.id) {
      throw new UnauthorizedException('Invalid user data');
    }
    return this.profileService.updateAvatar(user.id, avatarUrl);
  }
}
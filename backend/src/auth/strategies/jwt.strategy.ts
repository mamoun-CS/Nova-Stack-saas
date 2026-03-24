import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') || 'nova-stack-secret',
    });
  }

  async validate(payload: { sub: string; email: string; role: string }) {
    console.log('[JWT Strategy] validate() called with payload:', payload);
    console.log('[JWT Strategy] sub (userId):', payload.sub);
    console.log('[JWT Strategy] email:', payload.email);
    console.log('[JWT Strategy] role:', payload.role);
    
    if (!payload.sub) {
      console.log('[JWT Strategy] ERROR: No sub in payload');
      throw new UnauthorizedException('Invalid token: missing sub');
    }
    
    const user = await this.authService.validateUser(payload.sub);
    console.log('[JWT Strategy] validateUser() result:', user ? 'User found' : 'User NOT found');
    if (!user) {
      console.log('[JWT Strategy] ERROR: User not found for sub:', payload.sub);
      throw new UnauthorizedException('User not found');
    }
    console.log('[JWT Strategy] User validated successfully, id:', user.id);
    return user;
  }
}

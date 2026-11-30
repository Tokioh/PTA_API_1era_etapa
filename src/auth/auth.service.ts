import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import type { SafeUser } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Role } from '../common/enums/role.enum';
import type { JwtPayload } from './interfaces/jwt-payload.interface';

export interface AuthResponse {
  user: SafeUser;
  access_token: string;
  token_type: 'Bearer';
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthResponse> {
    const user = await this.usersService.create({
      ...registerDto,
      role: Role.CUSTOMER,
    });

    return this.buildAuthResponse(user);
  }

  async login(loginDto: LoginDto): Promise<AuthResponse> {
    const userWithPassword = await this.usersService.findByEmailWithPassword(
      loginDto.email,
    );

    if (!userWithPassword) {
      throw new UnauthorizedException('Credenciales inválidas.');
    }

    if (!userWithPassword.isActive) {
      throw new UnauthorizedException('La cuenta de usuario está desactivada.');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      userWithPassword.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciales inválidas.');
    }

    const safeUser = this.usersService.sanitizeUser(userWithPassword);
    return this.buildAuthResponse(safeUser);
  }

  async getProfile(userId: string): Promise<SafeUser> {
    return this.usersService.findOne(userId);
  }

  private buildAuthResponse(user: SafeUser): AuthResponse {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const access_token = this.jwtService.sign(payload);

    return {
      user,
      access_token,
      token_type: 'Bearer',
    };
  }
}

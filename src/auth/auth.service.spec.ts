import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { UsersService, SafeUser } from '../users/users.service';
import { Role } from '../common/enums/role.enum';
import { User } from '../users/entities/user.entity';

describe('AuthService (Unit)', () => {
  let service: AuthService;
  let usersService: Record<string, jest.Mock>;
  let jwtService: { sign: jest.Mock };

  const safeUser: SafeUser = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Kevin Alonso',
    email: 'kevin@techstore.ec',
    role: Role.CUSTOMER,
    isActive: true,
    orders: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    usersService = {
      create: jest.fn(),
      findByEmailWithPassword: jest.fn(),
      findOne: jest.fn(),
      sanitizeUser: jest.fn((u: User) => {
        const { password: _p, ...rest } = u;
        return rest;
      }),
    };

    jwtService = {
      sign: jest.fn().mockReturnValue('mock-jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('debe registrar un cliente por defecto y retornar JWT Bearer', async () => {
    usersService.create.mockResolvedValue(safeUser);

    const res = await service.register({
      name: 'Kevin Alonso',
      email: 'kevin@techstore.ec',
      password: 'Password123!',
    });

    expect(usersService.create).toHaveBeenCalledWith({
      name: 'Kevin Alonso',
      email: 'kevin@techstore.ec',
      password: 'Password123!',
      role: Role.CUSTOMER,
    });
    expect(res.access_token).toBe('mock-jwt-token');
    expect(res.token_type).toBe('Bearer');
    expect(res.user.role).toBe(Role.CUSTOMER);
  });

  it('debe propagar ConflictException cuando el correo ya está registrado', async () => {
    usersService.create.mockRejectedValue(
      new ConflictException('Ya existe un usuario registrado'),
    );

    await expect(
      service.register({
        name: 'Duplicado',
        email: 'kevin@techstore.ec',
        password: 'Password123!',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('debe autenticar correctamente y firmar JWT con sub, email y role', async () => {
    const hashedPassword = await bcrypt.hash('Password123!', 4);
    usersService.findByEmailWithPassword.mockResolvedValue({
      ...safeUser,
      password: hashedPassword,
    });

    const res = await service.login({
      email: 'kevin@techstore.ec',
      password: 'Password123!',
    });

    expect(res.access_token).toBe('mock-jwt-token');
    expect(jwtService.sign).toHaveBeenCalledWith({
      sub: safeUser.id,
      email: safeUser.email,
      role: safeUser.role,
    });
  });

  it('debe lanzar UnauthorizedException si la contraseña no coincide', async () => {
    const hashedPassword = await bcrypt.hash('Correcta123!', 4);
    usersService.findByEmailWithPassword.mockResolvedValue({
      ...safeUser,
      password: hashedPassword,
    });

    await expect(
      service.login({
        email: 'kevin@techstore.ec',
        password: 'Incorrecta!',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('debe lanzar UnauthorizedException si el usuario no existe o está inactivo', async () => {
    usersService.findByEmailWithPassword.mockResolvedValueOnce(null);

    await expect(
      service.login({ email: 'noexiste@techstore.ec', password: 'Password123!' }),
    ).rejects.toThrow(UnauthorizedException);

    usersService.findByEmailWithPassword.mockResolvedValueOnce({
      ...safeUser,
      isActive: false,
      password: 'hash',
    });

    await expect(
      service.login({ email: 'kevin@techstore.ec', password: 'Password123!' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});

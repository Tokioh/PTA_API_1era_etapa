import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { Role } from '../common/enums/role.enum';

export type SafeUser = Omit<User, 'password'>;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<SafeUser> {
    const normalizedEmail = createUserDto.email.toLowerCase().trim();

    const existing = await this.userRepository.findOne({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new ConflictException(
        `Ya existe un usuario registrado con el correo "${normalizedEmail}"`,
      );
    }

    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

    const user = this.userRepository.create({
      name: createUserDto.name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: createUserDto.role ?? Role.CUSTOMER,
      isActive: true,
    });

    const saved = await this.userRepository.save(user);
    return this.sanitizeUser(saved);
  }

  async findAll(): Promise<SafeUser[]> {
    const users = await this.userRepository.find({
      order: { createdAt: 'DESC' },
    });
    return users.map((user) => this.sanitizeUser(user));
  }

  async findOne(id: string): Promise<SafeUser> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(
        `El usuario con el ID "${id}" no fue encontrado`,
      );
    }
    return this.sanitizeUser(user);
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    const normalizedEmail = email.toLowerCase().trim();
    return this.userRepository.findOne({
      where: { email: normalizedEmail },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async updateRole(id: string, dto: UpdateUserRoleDto): Promise<SafeUser> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(
        `El usuario con el ID "${id}" no fue encontrado`,
      );
    }

    user.role = dto.role;
    const saved = await this.userRepository.save(user);
    return this.sanitizeUser(saved);
  }

  async remove(id: string): Promise<{ message: string; id: string }> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(
        `El usuario con el ID "${id}" no fue encontrado`,
      );
    }

    await this.userRepository.remove(user);
    return {
      message: `El usuario con ID "${id}" ha sido eliminado exitosamente.`,
      id,
    };
  }

  sanitizeUser(user: User): SafeUser {
    const { password: _password, ...safe } = user;
    return safe;
  }
}

import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Role } from '../../common/enums/role.enum';

export class UpdateUserRoleDto {
  @ApiProperty({
    description: 'Nuevo rol a asignar al usuario',
    enum: Role,
    example: Role.ADMIN,
  })
  @IsEnum(Role, { message: 'El rol debe ser "admin" o "customer"' })
  role: Role;
}

import { PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './signUp-user.dto';
import { IsString } from 'class-validator';

export class RefreshUserDto extends PartialType(CreateUserDto) {

  @IsString()
  refreshToken: string;

}
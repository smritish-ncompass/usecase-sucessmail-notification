import { forwardRef, Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Audit, User, UserPassword, UserRole } from './entities/user.entity';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { QueueModule } from 'src/queue/queue.module';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationModule } from 'src/notification/notification.module';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserPassword, UserRole, Audit, ConfigModule]),
  JwtModule.register({
    global: true,
    secret: process.env.JWT_ACCESS_TOKEN_SECRET,
    signOptions: {
      expiresIn: parseInt(process.env.JWT_ACCESS_TOKEN_EXPIRATION_MS!, 10)
    }
  }),
  forwardRef(() => QueueModule),
  forwardRef(() => NotificationModule),
  ScheduleModule.forRoot()
  ],

  controllers: [
    UserController
  ],

  providers: [
    UserService
  ],

  exports: [UserService]

})
export class UserModule { }

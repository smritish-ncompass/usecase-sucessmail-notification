import { ClassSerializerInterceptor, Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { UserModule } from './user/user.module';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { TransformInterceptor } from './utils/response.interceptor';
import { EmailModule } from './email/email.module';
import { QueueModule } from './queue/queue.module';
import { NotificationModule } from './notification/notification.module';
import { BullModule } from '@nestjs/bullmq';

@Module({
  imports: [
    DatabaseModule,
    UserModule,
    EmailModule,
    QueueModule,
    BullModule.forRoot({
      connection: {
        host: process.env.BULLMQ_HOST,
        port: parseInt(process.env.BULLMQ_PORT!, 10),
      },
    }),
    NotificationModule,
  ],
  controllers: [AppController],
  providers: [
    AppService, {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ClassSerializerInterceptor
    }
  ],
})
export class AppModule { }

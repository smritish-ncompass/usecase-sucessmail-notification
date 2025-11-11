// notification.module.ts
import { forwardRef, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { NotificationService } from './notification.service';
import { NotificationConsumer } from './notification.consumer';
import { EmailModule } from 'src/email/email.module';
import { UserModule } from 'src/user/user.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: process.env.notificationQueue,
    }),
    EmailModule, forwardRef(() => UserModule)
  ],
  providers: [NotificationService, NotificationConsumer],
  exports: [NotificationService, NotificationConsumer],

})
export class NotificationModule { }

import { forwardRef, Module } from '@nestjs/common';
import { ProducerService } from './producer.service';
import { ConsumerService } from './consumer.service';
import { EmailModule } from 'src/email/email.module';
import { UserModule } from 'src/user/user.module';

@Module({
    imports:[EmailModule, forwardRef(() => UserModule)],
    providers: [ProducerService, ConsumerService],
    exports: [ProducerService, ConsumerService],
})
export class QueueModule { } 

import { Processor, InjectQueue, WorkerHost } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { EmailService } from 'src/email/email.service';

@Processor(process.env.notificationQueue!)
export class NotificationConsumer extends WorkerHost {

    constructor(
        @InjectQueue(process.env.notificationQueue) private readonly notificationQueue: Queue,
        private emailService: EmailService
    ) { super() }

    async process(job: Job<any, any, string>): Promise<any> {
        const { eventId, eventDate, email } = job.data;
        const now = Date.now();
        const eventEndDate = new Date(eventDate)
        if (eventEndDate.getTime() < now) {
            await this.sendNotification(email);
            await this.notificationQueue.removeJobScheduler(job.repeatJobKey!);
            return;
        }

        await this.sendNotification(email);
    }

    private async sendNotification(email: any) {
        console.log("sending mail")
        await this.emailService.sendEmail(email);
    }
}

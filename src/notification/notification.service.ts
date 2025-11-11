import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

const REMINDER_CRON_MAP: Record<string, string> = {
    daily: '0 0 * * *',          // Every day at midnight
    weekly: '0 0 * * 0',         // Every Sunday at midnight
    'bi-weekly': '0 0 * * 0/2',  // Every second Sunday at midnight
    'quarter-weekly': '0 0 * * 0/3', // Every third Sunday at midnight
    monthly: '0 0 1 * *',        // On the 1st of every month at midnight
    yearly: '0 0 1 1 *',         // Every year on Jan 1st at midnight
}

@Injectable()
export class NotificationService {

    constructor(@InjectQueue('notification') private notificationQueue: Queue) { }

    async scheduleDailyNotification(eventId: string, eventDate: Date, reminderType: string, email: object, customTime?: Date, timeZone?: string) {
        const now = Date.now();
        let options: any

        if (eventDate.getTime() <= now) {
            options = {
                
            }
        } else if (reminderType == 'custom') {
            const delayInMs = customTime!.getTime() - Date.now()
            options = {
                delay: delayInMs
            }
        } else {
            options = {
                repeat: {
                    pattern: REMINDER_CRON_MAP[reminderType],
                    tz: timeZone ?? 'UTC'
                },
                removeOnComplete: true,
            }
        }
        await this.notificationQueue.add(
            'sendNotification',
            { eventId, eventDate, email },
            options
        );
        this.notificationQueue.getJobCounts().then(console.log);
        this.notificationQueue.on('error', (job, ) => {
            console.error('Job failed:', job);
        });

    }
}

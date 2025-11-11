import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import amqp, { ChannelWrapper } from 'amqp-connection-manager';
import { Channel } from 'amqplib';

@Injectable()
export class ProducerService {
  private channelWrapper: ChannelWrapper;
  constructor() {
    const connection = amqp.connect(['amqp://localhost']);
    this.channelWrapper = connection.createChannel({
      setup: (channel: Channel) => {
        channel.assertQueue('emailQueue', { durable: true });
        channel.assertQueue('userDataEmailQueue', { durable: true });
        channel.assertQueue('notificationEmailQueue', { durable: true });
      },
    });
  }

  async addToEmailQueue(mail: any, type?: 'successResponse' | 'notification', delayInMs?: number,) {
    try {
      if (type == 'successResponse') {
        await this.channelWrapper.sendToQueue(
          process.env.emailQueue!,
          Buffer.from(JSON.stringify(mail)),
          {
            persistent: true,
          },
        );
      } else if (type == 'notification') {
        await this.channelWrapper.sendToQueue(
          process.env.notificationEmailQueue!,
          Buffer.from(JSON.stringify(mail)),
          {
            headers: { 'x-delay' : delayInMs || 0},
            persistent: true
          }
        )
      } else {
        await this.channelWrapper.sendToQueue(
          process.env.userDataEmailQueue!,
          Buffer.from(JSON.stringify(mail)),
          {
            persistent: true,
          },
        );
      }
      Logger.log('Sent To Queue');
    } catch (error) {
      throw new HttpException(
        'Error adding mail to queue',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

}
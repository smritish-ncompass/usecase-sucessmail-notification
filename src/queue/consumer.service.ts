import { Injectable, OnModuleInit, Logger, Inject } from '@nestjs/common';
import amqp, { ChannelWrapper } from 'amqp-connection-manager';
import { ConfirmChannel } from 'amqplib';
import { Channel } from 'amqplib';
import { EmailService } from 'src/email/email.service';
import { UserService } from 'src/user/user.service';

@Injectable()
export class ConsumerService implements OnModuleInit {
  private channelWrapper: ChannelWrapper;
  private readonly logger = new Logger(ConsumerService.name);
  @Inject(UserService)
  private readonly userService: UserService

  constructor(private emailService: EmailService) {
    const connection = amqp.connect(['amqp://localhost']);
    this.channelWrapper = connection.createChannel({
      setup: (channel: Channel) => {
        channel.assertQueue(process.env.emailQueue!, { durable: true });
        channel.assertQueue(process.env.userDataEmailQueue!, { durable: true });
      },
    });
  }

  public async onModuleInit() {
    try {
      await this.channelWrapper.addSetup(async (channel: ConfirmChannel) => {

        await channel.consume(process.env.emailQueue!, async (message) => {

          if (message) {
            const content = JSON.parse(message.content.toString());
            this.logger.log('Received message:', content);
            await this.emailService.sendEmail(content);
            channel.ack(message);
          }

        });

        await channel.consume(process.env.userDataEmailQueue!, async (message) => {

          if (message) {

            const attachments: any[] = []
            const content = JSON.parse(message.content.toString());
            const { type } = content
            this.logger.log('Received message:', content);

            const userPDFData = await this.userService.generatePDF()
            const userData = await this.userService.createExcel()

            const pdfAttachement = {
              filename: "data.pdf",
              content: userPDFData,
              contentType: 'application/pdf'
            }

            const excelAttachement = {
              filename: "data.xlsx",
              content: userData,
              contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            }

            if (type == 'pdf') {
              attachments.push(pdfAttachement)
            } else if (type == 'excel') {
              attachments.push(excelAttachement)
            } else {
              attachments.push(excelAttachement)
              attachments.push(pdfAttachement)
            }

            const fileContent = {
              ...content,
              type: undefined,
              attachments
            }

            await this.emailService.sendEmail(fileContent);
            channel.ack(message)
          }
        });

        await channel.consume(process.env.notificationEmailQueue!, async (message) => {
          if (message) {
            const content = JSON.parse(message.content.toString());
            this.logger.log('Notification message:', content);
            await this.emailService.sendEmail(content);
            channel.ack(message);
          }

        });

      });
      this.logger.log('Consumer service started and listening for messages.');
    } catch (err) {
      this.logger.error('Error starting the consumer:', err);
    }
  }
}
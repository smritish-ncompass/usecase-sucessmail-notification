import { MailerService } from '@nestjs-modules/mailer';
import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';

@Injectable()
export class EmailService {
  constructor(
    private mailerService: MailerService,
  ) { }

  async sendEmail(options: { email: string; subject: string; html: string; attachments: any }) {
    try {
      const message = {
        to: options.email,
        subject: options.subject,
        html: options.html,
        attachments: options.attachments ?? null
      };
      const emailSend = await this.mailerService.sendMail({
        ...message,
      });
      return emailSend;
    } catch (error) {
      throw new HttpException('Error', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
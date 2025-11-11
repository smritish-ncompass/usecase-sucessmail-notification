import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { CreateUserDto } from './dto/signUp-user.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Audit, User, UserPassword, UserRole } from './entities/user.entity';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { LoginUserDto } from './dto/login-user.dto';
import { JwtService } from '@nestjs/jwt'
import { RefreshUserDto } from './dto/refresh-user.dto';
import { ProducerService } from 'src/queue/producer.service';
import * as ExcelJS from 'exceljs';
import { GetDataDto } from './dto/get-data.dto';
import PDFDocument, { path } from 'pdfkit';
import wkhtmltopdf from 'wkhtmltopdf'
import fs from 'fs'
import { SetNotificationDto } from './dto/set-notification.dto';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { NotificationService } from 'src/notification/notification.service';
import moment from 'moment-timezone'

const REMINDER_CRON_MAP: Record<string, string> = {
  daily: '0 0 * * *',          // Every day at midnight
  weekly: '0 0 * * 0',         // Every Sunday at midnight
  'bi-weekly': '0 0 * * 0/2',  // Every second Sunday at midnight
  'quarter-weekly': '0 0 * * 0/3', // Every third Sunday at midnight
  monthly: '0 0 1 * *',        // On the 1st of every month at midnight
  yearly: '0 0 1 1 *',         // Every year on Jan 1st at midnight
}

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(UserPassword)
    private userPasswordsRepository: Repository<UserPassword>,
    @InjectRepository(UserRole)
    private userRolesRepository: Repository<UserRole>,
    @InjectRepository(Audit)
    private auditRepository: Repository<Audit>,
    private jwtService: JwtService,
    private producerService: ProducerService,
    private notificationService: NotificationService,
    private readonly schedulerRegistry: SchedulerRegistry
  ) { }

  async signUp(createUserDto: CreateUserDto) {

    const userAlreadyExists = await this.usersRepository.findOneBy({ email: createUserDto.email })

    if (userAlreadyExists) {
      throw new ConflictException("Email already registered!")
    }

    const hash = await bcrypt.hash(createUserDto.password, parseInt(process.env.SALT_ROUNDS!, 10));

    const password = await this.userPasswordsRepository.save({ pass: hash })

    const role = await this.userRolesRepository.findOneBy({ role: createUserDto.role })
      ??
      await this.userRolesRepository.save({ role: createUserDto.role })

    const user: User = this.usersRepository.create({
      ...createUserDto,
      role: role,
      password,
      createdAt: new Date().toISOString().split('T')[0]
    })

    const createdUser = await this.usersRepository.save(user)

    const emailData = {
      email: user.email,
      subject: 'Welcome to Our Community',
      html: `<p>Hello ${user.name},</p>
        <p>Welcome to our community! Your account is now active.</p>
        <p>Enjoy your time with us!</p>`,
    };

    await this.producerService.addToEmailQueue(emailData, 'successResponse')

    return createdUser
  }

  async login(loginUserDto: LoginUserDto) {

    const user = await this.usersRepository.findOne({

      select: ['name', 'role', 'id', 'password', 'refreshToken'],
      where: { email: loginUserDto.email },
      relations: ["password", "role"]

    })

    if (!user) {
      throw new UnauthorizedException("Incorrect Credentials!")
    }
    const password = loginUserDto.password
    const hash = user.password.pass
    const isMatch = await bcrypt.compare(password, hash);

    if (!isMatch) {
      throw new UnauthorizedException("Incorrect Credentials!")
    }

    const payload = { id: user.id, role: user.role.role };

    const access_token = await this.jwtService.signAsync(payload)

    const refresh_token = await this.jwtService.signAsync(payload, {
      secret: process.env.JWT_REFRESH_TOKEN_SECRET,
      expiresIn: parseInt(process.env.JWT_REFRESH_TOKEN_EXPIRATION_MS!, 10)
    })

    user.refreshToken = refresh_token

    await this.usersRepository.save(user)

    return {
      access_token,
      refresh_token
    }

  }

  async refresh(refreshUserDto: RefreshUserDto) {

    const { refreshToken } = refreshUserDto

    try {
      const payload = await this.jwtService.verifyAsync(
        refreshToken,
        {
          secret: process.env.JWT_REFRESH_TOKEN_SECRET
        }
      );
      const user = await this.usersRepository.findOne({
        select: ["id", "role", "refreshToken"],
        where: { id: payload.id },
        relations: ['role']
      })

      if (!(user && user.refreshToken == refreshToken)) {
        throw new UnauthorizedException("error 1")
      }

      const newPayload = { id: user.id, role: user.role.role };

      const new_access_token = await this.jwtService.signAsync(newPayload)

      return {
        access_token: new_access_token
      }

    } catch (e) {
      throw new UnauthorizedException("error 2");
    }

  }

  async getData(getDataDto: GetDataDto) {

    const { email, name, type } = getDataDto

    const emailData = {
      email: email,
      subject: 'Welcome to Our Community',
      html: `<p>Hello ${name},</p>
        <p>Here is the user data.</p>`,
      type
    };

    await this.producerService.addToEmailQueue(emailData)

    return
  }

  // async setNotification(setNotificationDto: SetNotificationDto) {

  //   const { email, name, title, description, eventDate, reminderType } = setNotificationDto

  //   const emailData = {
  //     email: email,
  //     subject: `Reminder for Event`,
  //     html: `<h1>${title}</h1>
  //       <p>Hello ${name}, this is a remider for ${title}.</p>,
  //       <p>${description}.</p>,
  //       <p>Event Date: ${eventDate}.</p>`,
  //   };

  //   if (Date.now() > eventDate.getTime()) {
  //     await this.producerService.addToEmailQueue(emailData, 'notification', 0)
  //     return
  //   }

  //   if (reminderType == 'custom') {
  //     const { leadInDays } = setNotificationDto
  //     const delayInMs = eventDate.getTime() - (leadInDays || 0) * 24 * 60 * 60 * 1000 - Date.now()
  //     await this.producerService.addToEmailQueue(emailData, 'notification', delayInMs)
  //     return
  //   }

  //   const cronExpression = REMINDER_CRON_MAP[reminderType];

  //   const job = new CronJob(cronExpression, async () => {
  //     if (Date.now() > eventDate.getTime()) {
  //       console.log('deleted')
  //       job.stop()
  //       this.schedulerRegistry.deleteCronJob(`${name}-${email}-${title}`)
  //       return
  //     } else {
  //       await this.producerService.addToEmailQueue(emailData, 'notification', 0)
  //     }
  //   });

  //   this.schedulerRegistry.addCronJob(`${name}-${email}-${title}`, job);

  //   job.start();

  //   return
  // }

  async bullMqNotification(setNotificationDto: SetNotificationDto) {

    const { email, name, title, description, eventDate, reminderType, customTime, timeZone } = setNotificationDto

    if (reminderType == 'custom') {
      throw new BadRequestException('Provide a valid customTime')
    }

    if (timeZone) {
      if (!moment.tz.names().includes(timeZone)) {
        throw new BadRequestException('Invalid time zone') 
      }
    }

    const emailData = {
      email: email,
      subject: `Reminder for Event`,
      html: `<h1>${title}</h1>
        <p>Hello ${name}, this is a remider for ${title}.</p>,
        <p>${description}.</p>,
        <p>Event Date: ${eventDate}.</p>`,
    };

    await this.notificationService.scheduleDailyNotification(`${name}-${email}-${title}`, eventDate, reminderType, emailData, customTime, timeZone)

    return "Notification Scheduled"
  }

  async findData() {
    return await this.usersRepository.find({ relations: ['role'] })
  }

  async createExcel() {

    const users = await this.usersRepository.find({ relations: ['role'] })

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Client History');

    worksheet.columns = [
      { header: 'id', key: 'id' },
      { header: 'name', key: 'name' },
      { header: 'email', key: 'email' },
    ];

    users.forEach((user) => {
      worksheet.addRow({
        id: user.id,
        name: user.name,
        email: user.email
      });
    })

    worksheet.getColumn('A').eachCell({ includeEmpty: true }, (cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'darkTrellis',
        fgColor: { argb: 'FFFFFF00' },
        bgColor: { argb: 'FF0000FF' }
      };
    })


    worksheet.getColumn('B').eachCell({ includeEmpty: true }, (cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'darkTrellis',
        fgColor: { argb: 'FFFFFF00' },
        bgColor: { argb: 'FF0000FF' }
      };
    }
    );

    return await workbook.xlsx.writeBuffer();
  }

  async generatePDF() {
    const userData = await this.usersRepository.find({ relations: ['role'] });

    const doc = new PDFDocument({ margin: 30, size: 'A4' });
    const buffers: Buffer[] = [];

    doc.on('data', buffers.push.bind(buffers));

    doc.fontSize(18).text('Sales Report', { align: 'center' });
    doc.moveDown(1);

    const rows = userData.map(user => [
      String(user.id),
      user.name,
      user.email,
      user.role.role,
      user.createdAt
    ]);

    const table = {
      headers: ['ID', 'Name', 'Email', 'Role', 'Created At'],
      columnStyles: ["*", "*", "*", "*", "*"],
      '--footer': '',
      data: rows,
    };

    doc.table(table);

    doc.moveDown(2);
    doc.fontSize(10).text('Generated by MyApp on ' + new Date().toLocaleString(), {
      align: 'center',
    });

    doc.end();

    return new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);
    });
  }

  async generatePDF1() {

    const userData = await this.usersRepository.find({ relations: ['role'] });
    let tableRows = '';

    userData.forEach(user => {
      tableRows += `
    <tr>
      <td>${user.id}</td>
      <td>${user.name}</td>
      <td>${user.email}</td>
      <td>${user.role.role}</td>
      <td>${user.createdAt}</td>
    </tr>
    `;
    }
    )

    let htmlTemplate = fs.readFileSync('pdf.html', 'utf8');
    let htmlfooter = fs.readFileSync('footer.html', 'utf8');

    let htmlContent = htmlTemplate.replace('{{tableRows}}', tableRows);

    const options = {
      footerHtml: htmlfooter,
      footerSpacing: 10,
      pageSize: 'A4'
    };

    wkhtmltopdf(htmlContent, options, function (err, stream) {
      if (err) {
        console.error('Error generating PDF:', err);
        return;
      }

      const outputStream = fs.createWriteStream('output.pdf');
      stream.pipe(outputStream);

      outputStream.on('finish', () => {
        console.log('PDF generated and saved as output.pdf');
      });
    })

  }

  async findOne(email: string) {

    return await this.usersRepository.findOne({
      where: { email: email },
      relations: ['role']
    });

  }

  async audit(user, message: string) {

    const date = new Date().toISOString().split('T')[0]

    return await this.auditRepository.save({
      user,
      changelog: message,
      createdAt: date
    })
  }

}

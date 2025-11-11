import { Controller, Get, Post, Body, Patch, Param, Delete, UseInterceptors, ClassSerializerInterceptor, Res, UseGuards, Query, Header } from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/signUp-user.dto';
import { LoginUserDto } from './dto/login-user.dto';
import { RefreshUserDto } from './dto/refresh-user.dto';
import { GetDataDto } from './dto/get-data.dto';
import { SetNotificationDto } from './dto/set-notification.dto';

@Controller('auth')
export class UserController {
  constructor(private readonly userService: UserService) { }

  @Post('signUp')
  async signUp(@Body() createUserDto: CreateUserDto) {
    return {
      message: "Sucessfully Created",
      data: await this.userService.signUp(createUserDto)
    };
  }

  @Get('getData')
  async getData(@Body() getDataDto: GetDataDto) {
    return {
      message: "Sucessfully Created",
      data: await this.userService.getData(getDataDto)
    };
  }

  // @Post('setNotification')
  // async setNotification(@Body() setNotificationDto: SetNotificationDto) {
  //   return {
  //     message: "Sucessfully Created",
  //     data: await this.userService.setNotification(setNotificationDto)
  //   };
  // }

  @Post('bullMqSetNotification')
  async bullMqSetNotification(@Body() setNotificationDto: SetNotificationDto) {
    return {
      message: "Sucessfully Created",
      data: await this.userService.bullMqNotification(setNotificationDto)
    };
  }

  @Post('login')
  async login(@Body() loginUserDto: LoginUserDto) {
    return {
      message: "Sucessfully Logged In",
      data: await this.userService.login(loginUserDto)
    };
  }

  @Post('refresh')
  async refresh(@Body() refreshUserDto: RefreshUserDto) {

    return {
      message: "Sucessfully Logged In",
      data: await this.userService.refresh(refreshUserDto)
    };

  }

}

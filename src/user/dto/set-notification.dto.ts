import { Transform } from "class-transformer"
import { IsDate, IsEmail, IsEnum, IsNumber, IsOptional, IsString } from "class-validator"

export class SetNotificationDto {

    @IsString()
    name: string

    @IsEmail()
    email: string

    @IsString()
    title: string

    @IsString()
    description: string

    @IsDate()
    @Transform(({ value }) => new Date(value))
    eventDate: Date

    @IsEnum(['daily', 'weekly', 'bi-weekly', 'monthly', 'quarter-weekly', 'yearly', 'custom'])
    reminderType: 'daily' | 'weekly' | 'bi-weekly' | 'monthly' | 'quarter-weekly' | 'yearly' | 'custom'
    
    @IsOptional()
    @IsDate()
    @Transform(({ value }) => new Date(value))
    customTime?: Date

    @IsOptional()
    @IsString()
    timeZone: string

    // @IsOptional()
    // @IsNumber()
    // leadInDays?: number

}

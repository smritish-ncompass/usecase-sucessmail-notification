import { IsEmail, IsEnum, IsPhoneNumber, IsString } from "class-validator"

export class CreateUserDto {

    @IsString()
    name: string

    @IsEmail()
    email: string

    @IsString()
    password: string

    @IsEnum({ owner: "owner", cashier: "cashier", manager: "manager", client: "client" })
    role: "owner" | "financer" | "manager" | "client"
}

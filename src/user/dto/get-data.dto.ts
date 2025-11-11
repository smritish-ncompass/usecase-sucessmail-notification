import { IsEmail, IsEnum, IsString } from "class-validator"

export class GetDataDto {

    @IsString()
    name: string

    @IsEmail()
    email: string

    @IsEnum({ pdf: "pdf", excel: "excel", both: 'both' })
    type: "pdf" | "excel" | "both"

}

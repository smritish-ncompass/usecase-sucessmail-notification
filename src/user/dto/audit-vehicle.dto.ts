import { IsBoolean, IsEnum, IsString } from "class-validator"

export class AuditVehicleDto {

   @IsBoolean()
   status: boolean

}

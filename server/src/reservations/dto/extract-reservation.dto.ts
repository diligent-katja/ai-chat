import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ExtractReservationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  email: string;
}

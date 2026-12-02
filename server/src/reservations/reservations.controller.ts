import { Body, Controller, Post } from '@nestjs/common';
import { ExtractReservationDto } from './dto/extract-reservation.dto';
import { ReservationsService } from './reservations.service';

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Post('extract')
  extract(@Body() body: ExtractReservationDto) {
    return this.reservations.extract(body.email);
  }
}

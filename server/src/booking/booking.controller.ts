import { Controller, Get, ParseIntPipe, Query } from '@nestjs/common';
import { BookingService } from './booking.service';

@Controller('booking')
export class BookingController {
  constructor(private readonly booking: BookingService) {}

  @Get('availability')
  availability(
    @Query('date') date: string,
    @Query('time') time: string,
    @Query('guests', ParseIntPipe) guests: number,
  ) {
    return this.booking.checkAvailability(date, time, guests);
  }
}

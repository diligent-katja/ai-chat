import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { DB_POOL } from '../db/db.module';

const SLOTS = ['18:00', '19:00', '20:00', '21:00'];
const MAX_GUESTS_PER_TABLE = 6;
const CAPACITY_PER_SLOT = 20;

export type AvailabilityResult =
  | { available: true }
  | { available: false; reason: string; alternatives?: string[]; suggestion?: string };

@Injectable()
export class BookingService {
  constructor(@Inject(DB_POOL) private readonly db: Pool) {}

  async checkAvailability(date: string, time: string, guests: number): Promise<AvailabilityResult> {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return { available: false, reason: 'Date must be in YYYY-MM-DD format.' };
    }
    if (guests > MAX_GUESTS_PER_TABLE) {
      return {
        available: false,
        reason: `The restaurant has no tables for more than ${MAX_GUESTS_PER_TABLE} guests at any time.`,
        suggestion: 'For larger groups, the guest should call the restaurant directly.',
      };
    }
    if (!SLOTS.includes(time)) {
      return {
        available: false,
        reason: 'Dinner reservations are possible only at full hours from 18:00 to 21:00.',
        alternatives: SLOTS,
      };
    }

    const free = await this.freeSeats(date, time);
    if (free < guests) {
      return {
        available: false,
        reason: 'Fully booked at that time.',
        alternatives: await this.freeSlots(date, guests),
      };
    }
    return { available: true };
  }

  async createReservation(name: string, date: string, time: string, guests: number) {
    const availability = await this.checkAvailability(date, time, guests);
    if (!availability.available) {
      return { success: false, ...availability };
    }

    const { rows } = await this.db.query(
      'insert into reservations (name, date, time, guests) values ($1, $2, $3, $4) returning id',
      [name, date, time, guests],
    );
    return { success: true, reservationId: `R-${rows[0].id}` };
  }

  private async freeSeats(date: string, time: string): Promise<number> {
    const { rows } = await this.db.query(
      'select coalesce(sum(guests), 0) as booked from reservations where date = $1 and time = $2',
      [date, time],
    );
    return CAPACITY_PER_SLOT - Number(rows[0].booked);
  }

  private async freeSlots(date: string, guests: number): Promise<string[]> {
    const result: string[] = [];
    for (const slot of SLOTS) {
      if ((await this.freeSeats(date, slot)) >= guests) result.push(slot);
    }
    return result;
  }

  async runTool(name: string, argsJson: string): Promise<unknown> {
    let args: any;
    try {
      args = JSON.parse(argsJson);
    } catch {
      return { error: 'Invalid tool arguments' };
    }

    switch (name) {
      case 'check_availability':
        return this.checkAvailability(args.date, args.time, args.guests);
      case 'create_reservation':
        return this.createReservation(args.name, args.date, args.time, args.guests);
      default:
        return { error: `Unknown tool: ${name}` };
    }
  }
}

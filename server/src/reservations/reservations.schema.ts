import { z } from 'zod';

export const ReservationSchema = z.object({
  type: z.enum(['reservation', 'cancellation', 'other']),
  name: z.string().nullable(),
  date: z.string().nullable().describe('Date exactly as written in the email, e.g. "subota"'),
  time: z.string().nullable().describe('24-hour format, e.g. "20:00"'),
  guests: z.number().int().nullable(),
  notes: z.string().nullable().describe('Special requests, or null'),
});

export type Reservation = z.infer<typeof ReservationSchema>;

import type OpenAI from 'openai';

export const BOOKING_TOOLS: OpenAI.Responses.Tool[] = [
  {
    type: 'function',
    name: 'check_availability',
    description:
      'Check if a dinner table is available at the hotel restaurant. ' +
      'Dinner reservations are possible at 18:00, 19:00, 20:00 or 21:00.',
    strict: true,
    parameters: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Date in YYYY-MM-DD format' },
        time: { type: 'string', description: 'Time in HH:MM 24-hour format, e.g. "20:00"' },
        guests: { type: 'integer', description: 'Number of guests' },
      },
      required: ['date', 'time', 'guests'],
      additionalProperties: false,
    },
  },
  {
    type: 'function',
    name: 'create_reservation',
    description:
      'Create a dinner reservation. Only call this after the guest has given their name ' +
      'and explicitly confirmed the date, time and number of guests.',
    strict: true,
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Guest name' },
        date: { type: 'string', description: 'Date in YYYY-MM-DD format' },
        time: { type: 'string', description: 'Time in HH:MM 24-hour format, e.g. "20:00"' },
        guests: { type: 'integer', description: 'Number of guests' },
      },
      required: ['name', 'date', 'time', 'guests'],
      additionalProperties: false,
    },
  },
];

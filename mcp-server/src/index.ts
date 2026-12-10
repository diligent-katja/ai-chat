import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import dotenv from 'dotenv';
import pg from 'pg';
import { z } from 'zod';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

const db = new pg.Pool({
	connectionString: process.env.DATABASE_URL,
	ssl: { rejectUnauthorized: false },
});

const SLOTS = ['18:00', '19:00', '20:00', '21:00'];
const MAX_GUESTS_PER_TABLE = 6;
const CAPACITY_PER_SLOT = 20;

async function freeSeats(date: string, time: string): Promise<number> {
	const { rows } = await db.query(
		'select coalesce(sum(guests), 0) as booked from reservations where date = $1 and time = $2',
		[date, time],
	);
	return CAPACITY_PER_SLOT - Number(rows[0].booked);
}

async function checkAvailability(date: string, time: string, guests: number) {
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
	if ((await freeSeats(date, time)) < guests) {
		const alternatives: string[] = [];
		for (const slot of SLOTS) {
			if ((await freeSeats(date, slot)) >= guests) alternatives.push(slot);
		}
		return { available: false, reason: 'Fully booked at that time.', alternatives };
	}
	return { available: true };
}

async function createReservation(name: string, date: string, time: string, guests: number) {
	const availability = await checkAvailability(date, time, guests);
	if (!availability.available) return { success: false, ...availability };

	const { rows } = await db.query(
		'insert into reservations (name, date, time, guests) values ($1, $2, $3, $4) returning id',
		[name, date, time, guests],
	);
	return { success: true, reservationId: `R-${rows[0].id}` };
}

function toResult(data: unknown) {
	return { content: [{ type: 'text' as const, text: JSON.stringify(data) }] };
}

const server = new McpServer({ name: 'hotel-booking', version: '1.0.0' });

server.registerTool(
	'check_availability',
	{
		title: 'Check table availability',
		description:
			'Check if a dinner table is available at the Hotel Demo Opatija restaurant. ' +
			'Dinner reservations are possible at 18:00, 19:00, 20:00 or 21:00.',
		inputSchema: {
			date: z.string().describe('Date in YYYY-MM-DD format'),
			time: z.string().describe('Time in HH:MM 24-hour format, e.g. "20:00"'),
			guests: z.number().int().describe('Number of guests'),
		},
	},
	async ({ date, time, guests }) => toResult(await checkAvailability(date, time, guests)),
);

server.registerTool(
	'create_reservation',
	{
		title: 'Create dinner reservation',
		description:
			'Create a dinner reservation at the Hotel Demo Opatija restaurant. Only call this after ' +
			'the guest has given their name and explicitly confirmed the date, time and number of guests.',
		inputSchema: {
			name: z.string().describe('Guest name'),
			date: z.string().describe('Date in YYYY-MM-DD format'),
			time: z.string().describe('Time in HH:MM 24-hour format, e.g. "20:00"'),
			guests: z.number().int().describe('Number of guests'),
		},
	},
	async ({ name, date, time, guests }) => toResult(await createReservation(name, date, time, guests)),
);

await server.connect(new StdioServerTransport());
console.error('hotel-booking MCP server running');

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export async function streamChat(
	messages: ChatMessage[],
	onDelta: (delta: string) => void,
	signal: AbortSignal,
): Promise<void> {
	const response = await fetch(`${API_URL}/chat/stream`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ messages }),
		signal,
	});

	if (!response.ok || !response.body) {
		throw new Error(`Request failed: ${response.status}`);
	}

	const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
	let buffer = '';

	while (true) {
		const { value, done } = await reader.read();
		if (done) break;

		buffer += value;
		const events = buffer.split('\n\n');
		buffer = events.pop() ?? '';

		for (const event of events) {
			if (!event.startsWith('data: ')) continue;
			const data = JSON.parse(event.slice(6));
			if (data.error) throw new Error(data.error);
			if (data.delta) onDelta(data.delta);
		}
	}
}

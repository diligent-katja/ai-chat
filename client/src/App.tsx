import { type FormEvent, useRef, useState } from 'react';
import { type ChatMessage, streamChat } from './api/chat';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './App.css';

const TOOL_LABELS: Record<string, string> = {
	check_availability: 'Checking availability…',
	create_reservation: 'Creating reservation…',
};

const SUGGESTED_QUESTIONS = [
	'Is breakfast included?',
	'Can I bring my dog?',
	'How much is a massage?',
	'Book a table for 2 tomorrow at 19:00',
];

export default function App() {
	const [ messages, setMessages ] = useState<ChatMessage[]>([]);
	const [ input, setInput ] = useState('');
	const [ isStreaming, setIsStreaming ] = useState(false);
	const [ error, setError ] = useState<string | null>(null);
	const abortRef = useRef<AbortController | null>(null);
	const [ toolStatus, setToolStatus ] = useState<string | null>(null);

	async function sendMessage(rawText: string) {
		const text = rawText.trim();
		if (!text || isStreaming) return;

		const history: ChatMessage[] = [
			...messages.filter((m) => m.content),
			{ role: 'user', content: text },
		];
		setMessages([ ...history, { role: 'assistant', content: '' } ]);
		setInput('');
		setError(null);
		setIsStreaming(true);

		const controller = new AbortController();
		abortRef.current = controller;

		try {
			await streamChat(
				history,
				{
					onDelta: (delta) => {
						setToolStatus(null);
						setMessages((prev) => {
							const last = prev[prev.length - 1];
							return [ ...prev.slice(0, -1), { ...last, content: last.content + delta } ];
						});
					},
					onSources: (sources) => {
						setMessages((prev) => {
							const last = prev[prev.length - 1];
							return [ ...prev.slice(0, -1), { ...last, sources } ];
						});
					},
					onTool: (name) => setToolStatus(TOOL_LABELS[name] ?? 'Working…'),
				},
				controller.signal,
			);
		} catch (err) {
			if (!controller.signal.aborted) {
				setError(err instanceof Error ? err.message : 'Something went wrong');
			}
		} finally {
			setIsStreaming(false);
			setToolStatus(null);
			abortRef.current = null;
		}
	}

	function handleSubmit(e: FormEvent) {
		e.preventDefault();
		sendMessage(input);
	}

	return (
		<div className="chat">
			<div className="messages">
				{messages.length === 0 && (
					<div className="welcome">
						<p>Hi! I'm the assistant of Hotel Demo Opatija. Ask me about the hotel or book a dinner table.</p>
						<div className="suggestions">
							{SUGGESTED_QUESTIONS.map((question) => (
								<button
									key={question}
									type="button"
									className="suggestion"
									onClick={() => sendMessage(question)}
								>
									{question}
								</button>
							))}
						</div>
					</div>
				)}

				{messages.map((m, i) => (
					<div key={i} className={`message ${m.role}`}>
						{m.role === 'assistant' ? (
							<>
								{m.content ? (
									<ReactMarkdown remarkPlugins={[ remarkGfm ]}>{m.content}</ReactMarkdown>
								) : (
									 '…'
								 )}
								{m.sources && m.sources.some((s) => m.content.includes(`[${s.id}]`)) && (
									<div className="sources">
										{m.sources
											.filter((s) => m.content.includes(`[${s.id}]`))
											.map((s) => (
												<span key={s.id} className="source" title={s.content}>
                          [{s.id}] {s.section}
                        </span>
											))}
									</div>
								)}
							</>
						) : (
							 m.content
						 )}
					</div>
				))}
				{toolStatus && <div className="tool-status">{toolStatus}</div>}
				{error && <div className="error">{error}</div>}
			</div>

			<form className="input-row" onSubmit={handleSubmit}>
				<input
					value={input}
					onChange={(e) => setInput(e.target.value)}
					placeholder="Type a message..."
					disabled={isStreaming}
				/>
				{isStreaming ? (
					<button type="button" onClick={() => abortRef.current?.abort()}>
						Stop
					</button>
				) : (
					 <button type="submit">Send</button>
				 )}
			</form>
		</div>
	);
}

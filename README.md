# AI Chat

A chat application with streaming responses, built while learning AI engineering.

## Structure
- `server/` – NestJS backend (OpenAI Responses API, SSE streaming)
- `client/` – React frontend (Vite, streaming chat UI with stop button)

## Running the server
cd server
cp .env.example .env   # add your OpenAI API key
npm install
npm run start:dev

## Running the client
cd client
npm install
npm run dev

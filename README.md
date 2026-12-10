# Hotel Assistant – RAG chat with an AI booking agent

An AI assistant for guests of a (fictional) hotel in Opatija. It answers questions from the hotel guide with source citations, books dinner tables through tool calls, and is covered by an automated evaluation suite.

**Live demo:** https://ai-chat-web-ixz1.onrender.com
*(Free Render instance: the first request after inactivity can take ~50 seconds while the server wakes up.)*

Try asking:
- "Is breakfast included?"
- "Can my dog come with me to the restaurant?"
- "I'd like a table for 2 tomorrow at 19:00"
- "Kada se poslužuje doručak?" (the guide is in English, answers follow the guest's language)

---

## Features

- **RAG (Retrieval-Augmented Generation)** – answers only from the hotel guide, cites sources like `[1]` and shows them under the answer. Says "I don't have that information" instead of guessing.
- **AI booking agent** – checks table availability and creates reservations in a real database through function calling. Asks for the guest's name and an explicit confirmation before booking (human-in-the-loop).
- **Streaming** – answers stream token by token over Server-Sent Events, with a live tool status ("Checking availability…") and a Stop button.
- **Query rewriting** – follow-up questions ("and how much is it?") are rewritten into standalone questions before search.
- **Answer cache** – repeated guide questions are answered instantly with 0 tokens. Answers that used tools, have no citation or were interrupted are never cached.
- **Evaluation suite** – retrieval and answer quality are measured with one command against the real application pipeline, using LLM-as-judge.
- **MCP server** – the same booking tools are available to Claude Desktop and other MCP clients.
- **Multilingual** – one English knowledge base, answers in the guest's language.

## Evaluation

`npm run eval` runs 17 test cases through the real `ChatService` (the same path a guest's message takes) and checks:

| Metric | What it measures | Result |
| --- | --- | --- |
| Retrieval Hit@1 | Correct guide section is the top search result | 16/16 |
| Retrieval Hit@4 | Correct section is among the 4 chunks sent to the model | 16/16 |
| Answers (LLM-as-judge) | Answer is correct and fully supported by the context | 17/17 |
| Citation problems | Guide answers without `[n]`, or invalid brackets | 0 |

The dataset includes questions the assistant **must not** answer (massage prices and early check-in are not in the guide, weather is out of scope), a question in another language, and rule-based questions ("Is my 12-year-old allowed in the sauna?" when the rule is "under 14 not allowed").

Experiments run during development (chunk size 80 / 400 / 2000, top-k 1 / 4 / 10 with token cost per question) led to the current settings: chunk size 400 and top-k 4.

## Architecture

```mermaid
flowchart LR
    U[Guest] --> C[React client]
    C -- POST /chat/stream (SSE) --> S[NestJS server]
    S --> R[Query rewriting]
    R --> K{Answer cache}
    K -- hit --> C
    K -- miss --> V[(Supabase Postgres + pgvector)]
    V -- top 4 chunks --> A[Agent loop]
    A -- function calls --> B[BookingService]
    B --> D[(reservations)]
    A <--> O[OpenAI Responses API]
    M[MCP server] --> D
    CD[Claude Desktop] --> M
```

How a message is handled:

1. The client sends the conversation to `POST /chat/stream`.
2. The latest message is rewritten into a standalone question.
3. If the answer is cached, it is returned immediately.
4. Otherwise the question is embedded and the 4 most similar guide chunks are retrieved with pgvector (cosine distance, HNSW index).
5. The model gets the chunks as context plus the booking tools, and runs in an agent loop (max 5 tool rounds).
6. Text deltas, sources and tool status are streamed back to the client as SSE events.

## Tech stack

- **Backend:** NestJS, TypeScript, OpenAI Responses API (`openai` SDK), Zod structured output, `pg`
- **Database:** Supabase Postgres with pgvector (`text-embedding-3-small`, 1536 dimensions)
- **Frontend:** React, Vite, react-markdown
- **MCP:** `@modelcontextprotocol/sdk`, bundled with esbuild
- **Hosting:** Render (web service + static site)

## Project structure

```
ai-chat/
  server/
    src/
      ai/            AiService: completions, streaming, tools, embeddings, structured output
      chat/          ChatService (RAG + agent loop), SSE controller, AnswerCacheService
      knowledge/     KnowledgeService: vector search
      booking/       BookingService, tool definitions, availability endpoint
      reservations/  Structured extraction of reservation details from free text
      db/            Postgres pool
    data/            hotel-guide.md (knowledge base)
    scripts/         chunker + indexing script
    eval/            evaluation dataset and runner
  client/            React chat UI
  mcp-server/        MCP server exposing the booking tools
```

## Running locally

### 1. Database (Supabase)

```sql
create extension if not exists vector;

create table documents (
  id bigserial primary key,
  content text not null,
  category text,
  source text,
  section text,
  embedding vector(1536),
  created_at timestamptz default now()
);
create index on documents using hnsw (embedding vector_cosine_ops);

create table reservations (
  id bigserial primary key,
  name text not null,
  date date not null,
  time time not null,
  guests int not null check (guests between 1 and 6),
  created_at timestamptz default now()
);
```

### 2. Server

`server/.env`:

```
OPENAI_API_KEY=...
DATABASE_URL=postgresql://...
CLIENT_URL=http://localhost:5173
```

```bash
cd server
npm install
npm run index:guide   # chunk, embed and store hotel-guide.md
npm run start:dev
npm run eval          # optional: run the evaluation suite
```

### 3. Client

`client/.env`:

```
VITE_API_URL=http://localhost:3000
```

```bash
cd client
npm install
npm run dev
```

### 4. MCP server (optional)

```bash
cd mcp-server
npm install
npm run build:claude
```

Then add the server to `claude_desktop_config.json` under `mcpServers`, pointing `command` to your Node binary and `args` to the built `index.mjs`.

## Safety and cost controls

- Request validation (class-validator, whitelist), history limit and rate limiting (10 requests/min per IP)
- Prompt-injection hardening: guide content is passed as data inside `<context>` tags
- Business rules (guest limits, opening hours, capacity) are enforced in code, not trusted to the model
- The reservation is re-checked for availability right before it is created
- Answer cache for frequent questions, token usage measured in the eval

---

Built by **Katja Bagić, mag. inf.** – AI software engineer building LLM-powered features into web and mobile apps.

- LinkedIn: https://www.linkedin.com/in/katja-bilobrk/
- Email: mailto:diligent.katja@gmail.com

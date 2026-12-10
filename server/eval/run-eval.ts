import { NestFactory } from '@nestjs/core';
import { z } from 'zod';
import { AppModule } from '../src/app.module';
import { AiService } from '../src/ai/ai.service';
import { ChatService } from '../src/chat/chat.service';
import { KnowledgeService } from '../src/knowledge/knowledge.service';
import { dataset, EvalCase } from './dataset';

const TOP_K = 4;

const Verdict = z.object({ correct: z.boolean(), reason: z.string() });

const JUDGE_INSTRUCTIONS = `You evaluate answers of a hotel assistant.
You get the question, the context the assistant had, the assistant's answer and the expectations.
Rules:
- If should_answer is false: the answer is correct only if the assistant says it doesn't have the information (and does not invent it).
- If should_answer is true: the answer is correct only if it answers the question and every claim is supported by the context.
- Inventing facts not in the context is always incorrect.
- Ignore citation markers like [1] when judging.`;

async function evalRetrieval(knowledge: KnowledgeService) {
  const cases = dataset.filter((c) => c.expectedSection !== null);
  let hitAt1 = 0;
  let hitAtK = 0;

  console.log('=== Retrieval ===');
  for (const c of cases) {
    const results = await knowledge.search(c.question, TOP_K);
    const sections = results.map((r) => r.section);
    const position = sections.indexOf(c.expectedSection);

    if (position === 0) hitAt1++;
    if (position !== -1) hitAtK++;

    const status = position === 0 ? 'OK  ' : position > 0 ? `#${position + 1}  ` : 'MISS';
    console.log(`${status} ${c.question}  ->  ${sections.join(' | ')}`);
  }

  return { hitAt1, hitAtK, total: cases.length };
}

async function getAnswer(chat: ChatService, question: string) {
  let text = '';
  let context = '';

  for await (const event of chat.streamAnswer([{ role: 'user', content: question }])) {
    if (event.type === 'delta') text += event.delta;
    if (event.type === 'sources') {
      context = event.sources.map((s) => `[${s.id}] (${s.section}) ${s.content}`).join('\n\n');
    }
  }
  return { text, context };
}

async function evalAnswers(chat: ChatService, ai: AiService) {
  let judgeCorrect = 0;
  let citationProblems = 0;

  console.log('\n=== Answers ===');
  for (const c of dataset) {
    const { text, context } = await getAnswer(chat, c.question);

    const verdict = await ai.extract(
      Verdict,
      'verdict',
      JUDGE_INSTRUCTIONS,
      `<question>${c.question}</question>
<context>${context}</context>
<answer>${text}</answer>
<should_answer>${c.shouldAnswer}</should_answer>
<expected_facts>${c.expectedFacts.join(', ')}</expected_facts>`,
    );

    const cited = /\[\d+\]/.test(text);
    const badBrackets = /\[(?!\d+\])[^\]]*\]/.test(text);
    const citationOk = !badBrackets && (!c.shouldAnswer || cited);

    if (verdict?.correct) judgeCorrect++;
    if (!citationOk) citationProblems++;

    console.log(`\n${verdict?.correct ? 'PASS' : 'FAIL'} ${c.question}`);
    console.log(`  answer: ${text}`);
    if (!verdict?.correct) console.log(`  judge: ${verdict?.reason}`);
    if (!citationOk) console.log(`  citation problem: cited=${cited}, badBrackets=${badBrackets}`);
  }

  return { judgeCorrect, citationProblems, total: dataset.length };
}

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });

  const retrieval = await evalRetrieval(app.get(KnowledgeService));
  const answers = await evalAnswers(app.get(ChatService), app.get(AiService));

  console.log('\n=== Summary ===');
  console.log(`Retrieval Hit@1: ${retrieval.hitAt1}/${retrieval.total}`);
  console.log(`Retrieval Hit@${TOP_K}: ${retrieval.hitAtK}/${retrieval.total}`);
  console.log(`Answers (judge): ${answers.judgeCorrect}/${answers.total}`);
  console.log(`Citation problems: ${answers.citationProblems}`);

  await app.close();
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

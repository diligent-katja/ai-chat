import { copyFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';

const outDir = join(homedir(), 'mcp-servers', 'hotel-booking');
mkdirSync(join(outDir, 'dist'), { recursive: true });

await build({
    entryPoints: ['src/index.ts'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    outfile: join(outDir, 'dist', 'index.mjs'),
    external: ['pg-native'],
    banner: {
        js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);",
    },
});

copyFileSync('.env', join(outDir, '.env'));
console.log(`Built MCP server to ${outDir}`);

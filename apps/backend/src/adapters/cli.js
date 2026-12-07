import { getAdapter } from './registry.js';

// Usage: node src/adapters/cli.js <TYPE> <targetUrl> [scanTarget | '{"json":"config"}']
const [type, targetUrl, extra] = process.argv.slice(2);
const config = extra?.trim().startsWith('{') ? JSON.parse(extra) : { scanTarget: extra };
const ac = new AbortController();
process.on('SIGINT', () => ac.abort());

const findings = await getAdapter(type).execute({
  runId: 'cli', targetUrl, config, signal: ac.signal,
});
console.log(JSON.stringify(findings, null, 2));
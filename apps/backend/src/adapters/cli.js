import { getAdapter } from './registry.js';

const [type, targetUrl, scanTarget] = process.argv.slice(2);
const ac = new AbortController();
process.on('SIGINT', () => ac.abort());

const findings = await getAdapter(type).execute({
  runId: 'cli', targetUrl, config: { scanTarget }, signal: ac.signal,
});
console.log(JSON.stringify(findings, null, 2));
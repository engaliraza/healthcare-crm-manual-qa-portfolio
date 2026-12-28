// Normal application (corrected state). Controlled faults cannot be active here.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

process.env.PORT ??= '4310';
export async function start(label: string) {
  if (!existsSync(resolve(import.meta.dirname, '../dist/index.html'))) {
    console.log('First start: building the browser application...');
    const { build } = await import('vite');
    await build({ logLevel: 'warn' });
  }
  const { createApp, VERSION } = await import('./app.ts');
  const { isSeeded, resetDemo } = await import('./seed.ts');
  if (!isSeeded()) resetDemo();
  const port = Number(process.env.PORT);
  // Listens on this computer only.
  createApp().listen(port, '127.0.0.1', () => console.log(`Wrenfield Admissions ${VERSION} (${label}) is running at http://localhost:${port}`));
}
if (process.argv[1]?.endsWith('start.ts')) await start('fictional demonstration');

import { rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dist = resolve(__dirname, '..', 'dist');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/** 开发态可能与 tsc --watch 并发写 dist，重试避免 ENOTEMPTY */
for (let attempt = 0; attempt < 5; attempt++) {
  try {
    await rm(dist, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 });
    console.log(`[ui-react] cleaned ${dist}`);
    break;
  } catch (error) {
    const retryable = error?.code === 'ENOTEMPTY' || error?.code === 'EBUSY' || error?.code === 'EPERM';
    if (!retryable || attempt === 4) throw error;
    await sleep(80 * (attempt + 1));
  }
}

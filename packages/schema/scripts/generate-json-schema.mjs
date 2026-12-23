import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { designJsonSchema } from '../dist/json-schema.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = `${JSON.stringify(designJsonSchema, null, 2)}\n`;

writeFileSync(join(root, 'design.schema.json'), json);
writeFileSync(join(root, 'dist', 'design.schema.json'), json);

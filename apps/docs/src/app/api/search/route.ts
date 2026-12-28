import { source } from '@/lib/source';
import { createFromSource } from 'fumadocs-core/search/server';

// 静态导出：索引写入产物，浏览器端搜索
export const revalidate = false;
export const { staticGET: GET } = createFromSource(source);

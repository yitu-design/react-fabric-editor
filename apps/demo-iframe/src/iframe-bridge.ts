export type StudioQueryParams = {
  key: string;
  width: number;
  height: number;
  sections: string[] | false | null;
  defaultSection: string | null;
  jsonUrl: string | null;
  publishLabel: string;
};

/** 解析 button-v1.js 拼进 iframe URL 的查询参数 */
export function parseStudioParams(search = window.location.search): StudioQueryParams {
  const params = new URLSearchParams(search);
  const sectionsRaw = params.get('sections');

  let sections: StudioQueryParams['sections'] = null;
  if (sectionsRaw === 'false') {
    sections = false;
  } else if (sectionsRaw) {
    sections = sectionsRaw.split(',').map(s => s.trim()).filter(Boolean);
  }

  return {
    key: params.get('KEY') || params.get('key') || 'DEMO_API_KEY',
    width: Number(params.get('width')) || 1080,
    height: Number(params.get('height')) || 1080,
    sections,
    defaultSection: params.get('defaultSection'),
    jsonUrl: params.get('jsonUrl'),
    publishLabel: params.get('publishLabel') || '完成',
  };
}

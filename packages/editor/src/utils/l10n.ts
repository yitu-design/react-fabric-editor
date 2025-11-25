/**
 * @file 国际化处理
 */

import { observable, toJS } from 'mobx';

// 语言对象
const l10n = observable({
  toolbar: {
    opacity: 'Opacity',
    effects: 'Effects',
    position: 'Position',
    ungroupElements: 'Ungroup',
    groupElements: 'Group',
  },
  workspace: {},
  scale: { reset: 'Reset' },
  sidePanel: {
    templates: 'Templates',
  },
});

// 获取语言对象
export const getTranslations = () => toJS(l10n);

// const isObject = (e: any) => e && typeof e === 'object';

import { debounce } from 'lodash-es';
import HistoryHandler, { TransactionType } from '../handlers/HistoryHandler';

// 只执行最后一次保存
export const saveOne = debounce((history: HistoryHandler, type: TransactionType) => {
  history.save(type);
}, 1000);

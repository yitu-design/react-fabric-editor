/**
 * 证件照的排版的专属 Section
 *  - 5寸相纸（127*89mm）
 *  - 6寸相纸（152*102mm）
 *  - 7寸相纸（178*127mm）
 */
import { observer } from 'mobx-react-lite';
import type { StoreType } from '../model/store';

export const IdphotoPanel: React.FC<{ store: StoreType }> = observer(({ store }) => {
  return (
    <div>
      <div>证件照的排版</div>
      <div>5寸相纸（127*89mm）</div>
      <div>6寸相纸（152*102mm）</div>
      <div>7寸相纸（178*127mm）</div>
    </div>
  );
});

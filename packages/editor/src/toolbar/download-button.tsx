import { Button } from '@/components/ui/button';
import { StoreType } from '../model/store';

export const DownloadButton = ({ store }: { store: StoreType }) => {
  console.log('DownloadButton store ---> ', store);
  return (
    <Button size="sm" style={{ width: 135 }}>
      下载
    </Button>
  );
};

export default DownloadButton;

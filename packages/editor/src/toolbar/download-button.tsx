import { Button } from '@/components/ui/button';
import { StoreType } from '../model/store';
import { Download } from 'lucide-react';

export const DownloadButton = ({ store }: { store: StoreType }) => {
  console.log('DownloadButton store ---> ', store);
  return (
    <Button size="sm" style={{ width: 155 }}>
      <Download />
      下载
    </Button>
  );
};

export default DownloadButton;

import { Button } from '@/components/ui/button';
import { StoreType } from '../model/store';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from 'antd';

export const DownloadButton = ({ store }: { store: StoreType }) => {
  // console.log('DownloadButton store ---> ', store);
  const [type, setType] = useState('png');
  const [quality, setQuality] = useState(1);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" style={{ width: 155 }}>
          <Download />
          Download
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80">
        <DropdownMenuItem disabled>File type</DropdownMenuItem>
        <DropdownMenuSeparator />
        <div style={{ padding: '10px' }}>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder={type} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="png">PNG</SelectItem>
              <SelectItem value="jpeg">JPEG</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <DropdownMenuItem disabled>Quality</DropdownMenuItem>
        <DropdownMenuSeparator />
        <div style={{ padding: '10px 20px' }}>
          <Slider
            min={0.2}
            max={1}
            value={quality}
            step={0.2}
            onChange={setQuality}
            marks={{
              0.2: '20%',
              0.4: '40%',
              0.6: '60%',
              0.8: '80%',
              1: '100%',
            }}
          />
        </div>
        <div style={{ padding: '10px' }}>
          <Button
            size="sm"
            className="w-full"
            onClick={() => {
              console.log(store);
            }}
          >
            <Download />
            Download {type.toUpperCase()}
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default DownloadButton;

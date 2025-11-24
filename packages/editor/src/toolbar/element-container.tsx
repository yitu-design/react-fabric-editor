import { useState, useRef } from 'react';
export const extendToolbar = ({
  type,
  usedItems,
  components,
}: {
  type: string;
  usedItems: Array<string | undefined>;
  components: any;
}) => {
  console.log('type ---> ', type);
  console.log('usedItems ---> ', usedItems);
  console.log('components ---> ', components);
  return <div>extendToolbar</div>;
};

export const ElementContainer = ({ items, itemRender }: { items: any; itemRender: any }) => {
  console.log('items ---> ', items);
  console.log('itemRender ---> ', itemRender);
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  return <div>ElementContainer</div>;
};

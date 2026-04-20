/**
 * 消除笔的交互panel
 */
import React, { useEffect } from 'react';
import type { StoreType } from '../model/store';
import { useProject } from '@/project';

export const InpaintPanel: React.FC<{ store: StoreType }> = () => {
  const project = useProject();

  useEffect(() => {
    const prev = project.skipSaving;
    project.skipSaving = true;
    return () => {
      project.skipSaving = prev;
    };
  }, []);

  return <div>消除笔的交互panel</div>;
};

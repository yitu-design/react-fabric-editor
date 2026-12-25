import type { CSSProperties } from 'react';
import { Toaster as Sonner, toast, type ToasterProps } from 'sonner';

import { useThemeScopeAttributes } from '@/hooks/theme-scope';
import { useTheme } from '@/theme/use-theme';

function Toaster(props: ToasterProps) {
  const { resolvedMode } = useTheme();
  const scope = useThemeScopeAttributes();

  return (
    <Sonner
      theme={scope?.['data-yd-mode'] ?? resolvedMode}
      className="toaster group"
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
        } as CSSProperties
      }
      {...props}
    />
  );
}

export { Toaster, toast };

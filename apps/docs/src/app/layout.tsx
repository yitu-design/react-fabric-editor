import type { Metadata } from 'next';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { Noto_Sans_SC } from 'next/font/google';
import { appName } from '@/lib/shared';
import { zhTranslations } from '@/lib/i18n';
import StaticSearchDialog from '@/components/static-search';
import './global.css';

const sans = Noto_Sans_SC({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://ydesign.dev'),
  title: { default: `${appName} 开发文档`, template: `%s | ${appName}` },
  description: 'YDesign 设计编辑器 SDK 中文开发文档',
};

export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="zh-CN" className={sans.className} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <RootProvider
          search={{
            SearchDialog: StaticSearchDialog,
          }}
          i18n={{
            locale: 'zh-CN',
            translations: zhTranslations,
          }}
        >
          {children}
        </RootProvider>
      </body>
    </html>
  );
}

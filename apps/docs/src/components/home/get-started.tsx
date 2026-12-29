import Link from 'next/link';
import { gitConfig } from '@/lib/shared';

const QUICK_START_SNIPPET = `pnpm create ydesign@latest
# 或在现有 React 项目中安装
pnpm add @ydesign/react-editor react react-dom mobx mobx-react-lite styled-components`;

export function GetStarted() {
  const githubUrl = `https://github.com/${gitConfig.user}/${gitConfig.repo}`;

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-14 pb-24 sm:py-20 sm:pb-28">
      <div className="rounded-2xl border border-fd-border bg-fd-card p-8 sm:p-10">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-xs font-medium tracking-widest text-fd-muted-foreground uppercase">快速开始</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-fd-foreground sm:text-3xl">
              几分钟跑起你的第一个白标编辑器
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-fd-muted-foreground sm:text-base">
              使用官方脚手架选择完整编辑器、极简画布或图片编辑模板（JS / TS），或按组件直接接入现有 React 应用。
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/docs/getting-started/installation"
                className="rounded-full bg-fd-primary px-5 py-2.5 text-sm font-medium text-fd-primary-foreground transition-opacity hover:opacity-90"
              >
                安装指南
              </Link>
              <a
                href="/studio/"
                className="rounded-full border border-fd-border bg-fd-background px-5 py-2.5 text-sm font-medium text-fd-foreground transition-colors hover:bg-fd-muted"
              >
                试用 Studio
              </a>
              <a
                href={githubUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-fd-border bg-fd-background px-5 py-2.5 text-sm font-medium text-fd-muted-foreground transition-colors hover:bg-fd-muted hover:text-fd-foreground"
              >
                GitHub
              </a>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-fd-border bg-fd-background p-5 font-mono text-xs leading-6 text-fd-foreground sm:text-sm">
            <pre className="m-0 whitespace-pre-wrap">{QUICK_START_SNIPPET}</pre>
          </div>
        </div>
      </div>
    </section>
  );
}

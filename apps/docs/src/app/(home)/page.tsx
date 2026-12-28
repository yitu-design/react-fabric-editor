import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-medium text-fd-muted-foreground">YDesign SDK</p>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">设计编辑器开发文档</h1>
      <p className="max-w-xl text-fd-muted-foreground">
        基于 `@ydesign/core` 与 `@ydesign/react-editor`，用文档、命令与 React 组件快速接入画布编辑器。
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/docs"
          className="rounded-full bg-fd-primary px-5 py-2.5 text-sm font-medium text-fd-primary-foreground transition-opacity hover:opacity-90"
        >
          进入文档
        </Link>
        <a
          href="/studio/"
          className="rounded-full border border-fd-border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-fd-muted"
        >
          在线演示
        </a>
      </div>
    </div>
  );
}

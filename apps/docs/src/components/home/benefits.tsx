import Link from 'next/link';
import { BENEFITS } from './data';

export function Benefits() {
  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-14 sm:py-20">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-widest text-fd-muted-foreground uppercase">核心优势</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-fd-foreground sm:text-3xl">
          为业务嵌入而设计的编辑器架构
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-fd-muted-foreground sm:text-base">
          不是只能整页套壳的成品工具，而是从数据模型、命令层到 React UI 都可按需裁剪的工程化 SDK。
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {BENEFITS.map(item => (
          <Link
            key={item.title}
            href={item.docHref}
            className="group flex flex-col justify-between rounded-xl border border-fd-border bg-fd-card p-6 transition-colors hover:border-fd-foreground/25 hover:bg-fd-accent/30"
          >
            <div>
              <h3 className="text-base font-semibold text-fd-foreground">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-fd-muted-foreground">{item.description}</p>
            </div>
            <span className="mt-4 inline-flex items-center text-xs font-medium text-fd-muted-foreground transition-colors group-hover:text-fd-foreground">
              查看文档 →
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

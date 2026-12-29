import Link from 'next/link';
import { FEATURE_GROUPS } from './data';

export function Features() {
  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-14 sm:py-20">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-widest text-fd-muted-foreground uppercase">能力速览</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-fd-foreground sm:text-3xl">
          开箱即用的静态设计编辑能力
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-fd-muted-foreground sm:text-base">
          覆盖平面设计编辑、样式控制、界面定制与多格式导出，全部对应文档中的公开 API。
        </p>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        {FEATURE_GROUPS.map(group => (
          <div
            key={group.title}
            className="flex flex-col justify-between rounded-xl border border-fd-border bg-fd-card p-6"
          >
            <div>
              <h3 className="text-base font-semibold text-fd-foreground">{group.title}</h3>
              <p className="mt-1.5 text-sm text-fd-muted-foreground">{group.description}</p>
              <ul className="mt-4 space-y-2 text-sm text-fd-foreground/90">
                {group.items.map(item => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-fd-foreground/50" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href={group.href}
              className="mt-5 inline-flex items-center text-xs font-medium text-fd-muted-foreground transition-colors hover:text-fd-foreground"
            >
              阅读相关文档 →
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}

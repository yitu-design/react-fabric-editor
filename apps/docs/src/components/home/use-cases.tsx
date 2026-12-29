import Link from 'next/link';
import { USE_CASES, type UseCaseItem } from './data';

function PreviewBanner({ item }: { item: UseCaseItem }) {
  return (
    <div className="relative flex aspect-[16/10] w-full flex-col items-center justify-center gap-1.5 overflow-hidden border-b border-fd-border bg-fd-muted/30 p-4 text-center">
      <span className="text-xs font-medium text-fd-muted-foreground">场景预览图占位</span>
      <span className="font-mono text-[11px] text-fd-muted-foreground/80">
        /home/use-case-{item.preview}.png
      </span>
      <span className="absolute bottom-3 left-3 rounded-md border border-fd-border bg-fd-background/90 px-2.5 py-1 text-[11px] font-medium text-fd-foreground">
        {item.industry}
      </span>
    </div>
  );
}

export function UseCases() {
  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-14 sm:py-20">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-widest text-fd-muted-foreground uppercase">应用场景</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-fd-foreground sm:text-3xl">
            一套 SDK，按业务形态裁剪成不同工具
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-fd-muted-foreground sm:text-base">
            界面分区、工具栏按钮、导出规格与模板来源全部由宿主掌控。点击任意场景直接进入 Studio 体验。
          </p>
        </div>
        <a
          href="/studio/"
          className="text-sm font-medium text-fd-foreground underline-offset-4 hover:underline"
        >
          打开完整 Studio →
        </a>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {USE_CASES.map(item => {
          const isInternalDoc = item.href.startsWith('/docs');
          const CardBody = (
            <>
              <PreviewBanner item={item} />
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="text-base font-semibold text-fd-foreground">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-fd-muted-foreground">{item.problem}</p>
                </div>
                <span className="mt-4 inline-flex items-center text-xs font-medium text-fd-foreground">
                  {item.ctaLabel} →
                </span>
              </div>
            </>
          );

          const cardClass =
            'group flex flex-col overflow-hidden rounded-xl border border-fd-border bg-fd-card transition-colors hover:border-fd-foreground/30';

          return isInternalDoc ? (
            <Link key={item.title} href={item.href} className={cardClass}>
              {CardBody}
            </Link>
          ) : (
            <a key={item.title} href={item.href} className={cardClass}>
              {CardBody}
            </a>
          );
        })}
      </div>
    </section>
  );
}

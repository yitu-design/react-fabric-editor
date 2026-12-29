import Link from 'next/link';
import { HERO_DATA } from './data';

export function Hero() {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col items-center px-6 pt-16 pb-12 text-center sm:pt-24 sm:pb-16">
      <p className="mb-4 text-xs font-medium tracking-widest text-fd-muted-foreground uppercase">
        {HERO_DATA.eyebrow}
      </p>
      <h1 className="text-4xl font-bold tracking-tight text-fd-foreground sm:text-6xl">
        {HERO_DATA.title}
      </h1>
      <p className="mt-5 max-w-2xl text-base leading-relaxed text-fd-muted-foreground sm:text-lg">
        {HERO_DATA.subtitle}
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href={HERO_DATA.primaryCta.href}
          className="rounded-full bg-fd-primary px-6 py-2.5 text-sm font-medium text-fd-primary-foreground transition-opacity hover:opacity-90"
        >
          {HERO_DATA.primaryCta.label}
        </Link>
        <a
          href={HERO_DATA.secondaryCta.href}
          className="rounded-full border border-fd-border bg-fd-background px-6 py-2.5 text-sm font-medium text-fd-foreground transition-colors hover:bg-fd-muted"
        >
          {HERO_DATA.secondaryCta.label}
        </a>
        <Link
          href="/docs/getting-started/create-ydesign"
          className="rounded-full border border-fd-border bg-fd-card px-4 py-2.5 font-mono text-xs text-fd-muted-foreground transition-colors hover:border-fd-foreground/30 hover:text-fd-foreground"
        >
          $ {HERO_DATA.cliCommand}
        </Link>
      </div>

      {/* 主导产品视觉锚点：占位区，后续直接放图替换 */}
      <div className="mt-12 w-full overflow-hidden rounded-2xl border border-fd-border bg-fd-card shadow-lg">
        <div className="flex items-center gap-2 border-b border-fd-border bg-fd-muted/40 px-4 py-2.5 text-left">
          <span className="size-2.5 rounded-full bg-fd-border" />
          <span className="size-2.5 rounded-full bg-fd-border" />
          <span className="size-2.5 rounded-full bg-fd-border" />
          <span className="ml-2 font-mono text-xs text-fd-muted-foreground">ydesign.dev/studio/</span>
        </div>
        <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 bg-fd-muted/30 p-6 text-center">
          <span className="text-sm font-medium text-fd-foreground/80">Studio 主界面预览图占位</span>
          <span className="font-mono text-xs text-fd-muted-foreground">apps/docs/public/home/studio-hero.png</span>
        </div>
      </div>
    </section>
  );
}

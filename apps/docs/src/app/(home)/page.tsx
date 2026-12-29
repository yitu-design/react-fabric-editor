import { Hero } from '@/components/home/hero';
import { Benefits } from '@/components/home/benefits';
import { UseCases } from '@/components/home/use-cases';
import { Features } from '@/components/home/features';
import { GetStarted } from '@/components/home/get-started';

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col">
      <Hero />
      <Benefits />
      <UseCases />
      <Features />
      <GetStarted />
    </main>
  );
}

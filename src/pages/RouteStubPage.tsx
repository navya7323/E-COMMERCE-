import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';

interface RouteStubPageProps {
  title: string;
  phaseLabel: string;
  description: string;
}

export function RouteStubPage({ title, phaseLabel, description }: RouteStubPageProps) {
  return (
    <div className="min-h-screen bg-[var(--bg-cream-primary)] text-[var(--text-espresso-primary)] flex flex-col">
      <header className="h-16 md:h-20 border-b border-[var(--border-light-subtle)] bg-[var(--bg-cream-primary)]">
        <div className="editorial-container h-full flex items-center justify-between">
          <Link to="/">
            <BrandLogo tone="dark-ink" showEmblem />
          </Link>
          <LanguageSwitcher tone="light" />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-8 text-center shadow-card-subtle space-y-4">
          <span className="eyebrow-label text-[var(--accent-gold-warm)]">{phaseLabel}</span>
          <h1 className="display-h2 text-[var(--text-espresso-primary)]">{title}</h1>
          <p className="text-sm leading-relaxed text-[var(--text-espresso-secondary)]">{description}</p>
          <div className="pt-2">
            <Link to="/">
              <EditorialButton variant="solid-dark">
                <span className="inline-flex items-center gap-2">
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to Foundation Home
                </span>
              </EditorialButton>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

import clsx from 'clsx';
import Heading from '@theme/Heading';
import Translate from '@docusaurus/Translate';
import styles from './styles.module.css';

/**
 * @param {{
 *   variant?: 'default' | 'muted' | 'developer';
 *   kickerId: string;
 *   kickerDefault: string;
 *   titleId: string;
 *   titleDefault: string;
 *   subtitleId?: string;
 *   subtitleDefault?: string;
 *   children: import('react').ReactNode;
 * }} props
 */
export default function HomepageSection({
  variant = 'default',
  kickerId,
  kickerDefault,
  titleId,
  titleDefault,
  subtitleId,
  subtitleDefault,
  children,
}) {
  return (
    <section className={clsx(styles.section, styles[variant])}>
      <div className={styles.backdrop} aria-hidden />
      <div className="container">
        <header className={styles.header}>
          <p className={styles.kicker}>
            <Translate id={kickerId}>{kickerDefault}</Translate>
          </p>
          <Heading as="h2" className={styles.title}>
            <Translate id={titleId}>{titleDefault}</Translate>
          </Heading>
          {subtitleId && subtitleDefault ? (
            <p className={styles.subtitle}>
              <Translate id={subtitleId}>{subtitleDefault}</Translate>
            </p>
          ) : null}
        </header>
        {children}
      </div>
    </section>
  );
}

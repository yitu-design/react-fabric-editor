import clsx from 'clsx';
import Heading from '@theme/Heading';
import Translate from '@docusaurus/Translate';
import styles from './styles.module.css';

/**
 * @typedef {object} FeatureItem
 * @property {import('react').ComponentType<{ size?: number; strokeWidth?: number; 'aria-hidden'?: boolean }>} Icon
 * @property {string} titleId
 * @property {string} titleDefault
 * @property {string} descId
 * @property {string} descDefault
 * @property {'sky' | 'amber' | 'rose' | 'emerald' | 'violet' | 'indigo' | 'slate'} [accent]
 */

/**
 * @param {{ items: FeatureItem[]; className?: string; style?: import('react').CSSProperties }} props
 */
export default function HomepageFeatureCards({ items, className, style }) {
  return (
    <div className={[styles.gridWrap, className].filter(Boolean).join(' ')} style={style}>
      <div className={styles.row}>
        {items.map(({ Icon, titleId, titleDefault, descId, descDefault, accent = 'slate' }, index) => (
          <article
            key={titleId}
            className={clsx(styles.card, styles[`accent_${accent}`])}
            style={{ animationDelay: `${index * 70}ms` }}
          >
            <span className={styles.index} aria-hidden>
              {String(index + 1).padStart(2, '0')}
            </span>
            <div className={styles.cardGlow} aria-hidden />
            <div className={styles.head}>
              <div className={styles.iconWell} aria-hidden>
                <Icon size={20} strokeWidth={1.7} />
              </div>
              <Heading as="h3" className={styles.title}>
                <Translate id={titleId}>{titleDefault}</Translate>
              </Heading>
            </div>
            <p className={styles.desc}>
              <Translate id={descId}>{descDefault}</Translate>
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

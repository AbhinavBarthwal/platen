import type { PaperColor } from '../../types/page';
import styles from './Sheet.module.css';

interface SheetProps {
  paperColor: PaperColor;
  jamShaking?: boolean;
}

/**
 * The paper itself. Its top edge follows the --paper-top custom property on
 * the workspace, so the page can roll down from the screen edge when the
 * writer starts typing and back up when they stop. It is continuous-form
 * (dot-matrix) stock: punched tractor holes and perforations run down both
 * margins. Fibres, specks and holes follow --paper-shift so they travel with
 * the text as the sheet feeds.
 */
export function Sheet({ paperColor, jamShaking = false }: SheetProps) {
  return (
    <div
      className={[styles.sheet, jamShaking ? styles.jam : ''].join(' ')}
      data-paper={paperColor}
      data-testid="paper-sheet"
      aria-hidden="true"
    >
      <div className={styles.grain} />
      <div className={styles.specks} />
      {/* Continuous-form tractor strips: punched holes + tear-off perforation */}
      <div className={`${styles.tractor} ${styles.tractorLeft}`} />
      <div className={`${styles.tractor} ${styles.tractorRight}`} />
      <div className={styles.edgeShade} />
    </div>
  );
}

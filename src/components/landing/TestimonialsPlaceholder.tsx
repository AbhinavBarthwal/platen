import styles from './Landing.module.css';

export function TestimonialsPlaceholder() {
  return (
    <section
      className={styles.sectionBlock}
      aria-labelledby="testimonials-heading"
    >
      <div className={styles.placeholderBox}>
        <p className={styles.eyebrow}>Reader notes</p>
        <h2 id="testimonials-heading" className={styles.placeholderTitle}>
          Testimonials placeholder
        </h2>
        <p className={styles.placeholderNote}>
          Reserved space for verified reader feedback after launch. No
          testimonials, names, or usage numbers are fabricated here.
        </p>
      </div>
    </section>
  );
}

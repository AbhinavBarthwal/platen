import styles from './Landing.module.css';

const FAQ_ITEMS = [
  {
    q: 'Why 3,000 characters?',
    a: 'Roughly 450–550 words — one physical typed page. A hard boundary stops over-editing and helps you finish a thought instead of opening an infinite document.',
  },
  {
    q: 'Is my writing private?',
    a: 'Yes. Platen has no user accounts and no server storage for v1. Everything you type stays inside your browser’s IndexedDB and localStorage on your own device.',
  },
  {
    q: 'Does it work offline?',
    a: 'Yes. Fonts, scripts, styles, and sound synthesis are bundled locally and cached by the service worker so you can install Platen as a PWA and write offline.',
  },
  {
    q: 'Is it free?',
    a: 'Yes. Platen is completely free to use with no paywalls, ads, or subscriptions.',
  },
];

export function FaqSection() {
  return (
    <section
      id="faq"
      className={styles.sectionBlock}
      aria-labelledby="faq-heading"
    >
      <div className={styles.sectionHeader}>
        <p className={styles.eyebrow}>FAQ</p>
        <h2 id="faq-heading" className={styles.sectionTitle}>
          Plain answers.
        </h2>
      </div>

      <div className={styles.faqList}>
        {FAQ_ITEMS.map((item) => (
          <details key={item.q} className={styles.faqItem}>
            <summary className={styles.faqQuestion}>{item.q}</summary>
            <p className={styles.faqAnswer}>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

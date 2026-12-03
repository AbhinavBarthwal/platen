import { useState } from 'react';
import { pickRandomPromptIndex, WRITING_PROMPTS } from '../../lib/prompts';
import { PromptsIcon } from '../icons/PlatenIcons';
import extraStyles from './DrawerExtras.module.css';
import styles from './DrawerShared.module.css';

interface PromptsDrawerProps {
  hasExistingText: boolean;
  onInsertPrompt: (promptText: string, mode: 'append' | 'new-page') => void;
  onClose: () => void;
}

export function PromptsDrawer({
  hasExistingText,
  onInsertPrompt,
  onClose,
}: PromptsDrawerProps) {
  const [index, setIndex] = useState<number>(() => pickRandomPromptIndex());
  const prompt = WRITING_PROMPTS[index];

  const handleShuffle = () => {
    setIndex((prev) => pickRandomPromptIndex(prev));
  };

  return (
    <section
      className={styles.popover}
      role="dialog"
      aria-label="Writing prompts and ideas"
    >
      <div className={styles.popoverHeader}>
        <div className={styles.popoverTitleRow}>
          <PromptsIcon />
          <h2 className={styles.popoverTitle}>
            Prompts ({WRITING_PROMPTS.length})
          </h2>
        </div>
        <button
          type="button"
          className={styles.closeBtn}
          aria-label="Close prompts"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <div className={extraStyles.promptCard}>
        <span className={extraStyles.categoryPill}>{prompt.category}</span>
        <p className={extraStyles.promptQuote}>{prompt.text}</p>
      </div>

      <div className={styles.footerActions}>
        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={handleShuffle}
        >
          Shuffle
        </button>
        {hasExistingText && (
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => onInsertPrompt(prompt.text, 'new-page')}
          >
            New page with prompt
          </button>
        )}
        <button
          type="button"
          className={styles.primaryBtn}
          onClick={() => onInsertPrompt(prompt.text, 'append')}
        >
          Use prompt
        </button>
      </div>
    </section>
  );
}

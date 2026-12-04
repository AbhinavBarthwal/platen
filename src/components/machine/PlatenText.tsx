import { Fragment, memo, useMemo, type ReactNode, type RefObject } from 'react';
import { splitGraphemes } from '../../lib/cap';
import { getCharJitter } from '../../lib/jitter';
import type { RibbonColor } from '../../types/page';
import styles from './Platen.module.css';

interface Token {
  kind: 'space' | 'newline' | 'word';
  text: string;
  start: number;
  end: number;
}

/**
 * Splits text into words, runs of spaces and newlines. Words also split right
 * after a hyphen or dash so the mirror gets the same break opportunities the
 * hidden textarea uses.
 */
function tokenize(text: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '\n') {
      out.push({ kind: 'newline', text: ch, start: i, end: i + 1 });
      i += 1;
    } else if (ch === ' ' || ch === '\t') {
      let j = i + 1;
      while (j < text.length && (text[j] === ' ' || text[j] === '\t')) j += 1;
      out.push({ kind: 'space', text: text.slice(i, j), start: i, end: j });
      i = j;
    } else {
      let j = i + 1;
      while (j < text.length && text[j] !== '\n' && text[j] !== ' ' && text[j] !== '\t') {
        const prev = text[j - 1];
        if ((prev === '-' || prev === '—' || prev === '–') && /[A-Za-zÀ-ɏ]/.test(text[j])) {
          break;
        }
        j += 1;
      }
      out.push({ kind: 'word', text: text.slice(i, j), start: i, end: j });
      i = j;
    }
  }
  return out;
}

interface PlatenTextProps {
  text: string;
  caretIndex: number;
  stampedIndex: number | null;
  isFocused: boolean;
  ribbonColor: RibbonColor;
  cols: number;
  caretRef: RefObject<HTMLSpanElement | null>;
  rootRef: RefObject<HTMLDivElement | null>;
}

/**
 * Visible typed text. Every word is an inline-block "cluster" (data-c) so the
 * platen can bend whole lines over the roller with per-cluster transforms.
 */
export const PlatenText = memo(function PlatenText({
  text,
  caretIndex,
  stampedIndex,
  isFocused,
  ribbonColor,
  cols,
  caretRef,
  rootRef,
}: PlatenTextProps) {
  const tokens = useMemo(() => tokenize(text), [text]);

  const caretNode = (
    <span
      ref={caretRef}
      key="caret"
      className={[styles.caret, isFocused ? styles.caretOn : ''].join(' ')}
      data-c=""
    >
      <span className={styles.underscore} />
    </span>
  );

  let caretPlaced = false;
  let glyphIndex = 0;
  let bangCount = 0;
  const nodes: ReactNode[] = [];

  tokens.forEach((tok, ti) => {
    const caretHere = !caretPlaced && caretIndex >= tok.start && caretIndex < tok.end;

    if (tok.kind === 'newline') {
      if (caretHere) {
        caretPlaced = true;
        nodes.push(caretNode);
      }
      glyphIndex += 1;
      nodes.push(<Fragment key={`n${ti}`}>{'\n'}</Fragment>);
      return;
    }

    if (tok.kind === 'space') {
      if (caretHere) {
        caretPlaced = true;
        const off = caretIndex - tok.start;
        nodes.push(<Fragment key={`s${ti}a`}>{tok.text.slice(0, off)}</Fragment>);
        nodes.push(caretNode);
        nodes.push(<Fragment key={`s${ti}b`}>{tok.text.slice(off)}</Fragment>);
      } else {
        nodes.push(<Fragment key={`s${ti}`}>{tok.text}</Fragment>);
      }
      glyphIndex += tok.text.length;
      return;
    }

    const graphemes = splitGraphemes(tok.text);
    let cursor = tok.start;
    const children: ReactNode[] = [];
    graphemes.forEach((g, gi) => {
      const start = cursor;
      cursor += g.length;
      if (!caretPlaced && caretIndex <= start) {
        caretPlaced = true;
        children.push(caretNode);
      }
      const struck = g.includes('̶');
      const shown = struck ? g.replace(/̶/g, '') : g;
      const jitter = getCharJitter(shown, glyphIndex);
      const stamped = stampedIndex !== null && stampedIndex >= start && stampedIndex < cursor;
      const isBang = shown === '!' && !struck;
      children.push(
        <span
          key={`g${gi}`}
          data-testid="mirror-glyph"
          data-bang={isBang ? `${bangCount}:${start}` : undefined}
          className={[
            styles.glyph,
            stamped ? styles.stamped : '',
            struck ? styles.struck : '',
            !struck && jitter.heavyInk ? styles.heavyInk : '',
            !struck && jitter.doubleStrike ? styles.doubleStrike : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{
            transform:
              jitter.offsetX || jitter.offsetY || jitter.rotateDeg
                ? `translate(${jitter.offsetX}px, ${jitter.offsetY}px) rotate(${jitter.rotateDeg}deg)`
                : undefined,
            opacity: struck ? undefined : jitter.opacity,
          }}
        >
          {shown}
        </span>
      );
      if (isBang) bangCount += 1;
      glyphIndex += 1;
    });

    nodes.push(
      <span
        key={`w${ti}`}
        className={graphemes.length > cols ? `${styles.cluster} ${styles.longWord}` : styles.cluster}
        data-c=""
      >
        {children}
      </span>
    );
  });

  if (!caretPlaced) nodes.push(caretNode);

  return (
    <div
      ref={rootRef}
      className={styles.mirror}
      style={{
        ['--ribbon-ink' as string]:
          ribbonColor === 'red' ? 'var(--paper-ribbon-red)' : 'var(--paper-ink-primary)',
      }}
      aria-hidden="true"
    >
      {nodes}
      {text.length === 0 || text.endsWith('\n') ? <span>{'​'}</span> : null}
    </div>
  );
});

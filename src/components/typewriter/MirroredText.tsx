import { Fragment, memo, useMemo, type RefObject } from 'react';
import { splitGraphemes } from '../../lib/cap';
import { getCharJitter } from '../../lib/jitter';
import type { FontSize, RibbonColor } from '../../types/page';
import styles from './MirroredText.module.css';

interface MirroredTextProps {
  text: string;
  caretIndex: number;
  stampedUtf16Index?: number | null;
  isFocused: boolean;
  fontSize: FontSize;
  ribbonColor: RibbonColor;
  caretRef: RefObject<HTMLSpanElement | null>;
}

interface IndexedToken {
  kind: 'space' | 'newline' | 'word';
  text: string;
  startUtf16: number;
  endUtf16: number;
}

function tokenizeLineAware(text: string): IndexedToken[] {
  const tokens: IndexedToken[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '\n') {
      tokens.push({ kind: 'newline', text: '\n', startUtf16: i, endUtf16: i + 1 });
      i += 1;
    } else if (ch === ' ' || ch === '\t') {
      let j = i + 1;
      while (j < text.length && (text[j] === ' ' || text[j] === '\t')) {
        j += 1;
      }
      tokens.push({
        kind: 'space',
        text: text.slice(i, j),
        startUtf16: i,
        endUtf16: j,
      });
      i = j;
    } else {
      let j = i + 1;
      while (
        j < text.length &&
        text[j] !== '\n' &&
        text[j] !== ' ' &&
        text[j] !== '\t'
      ) {
        j += 1;
      }
      tokens.push({
        kind: 'word',
        text: text.slice(i, j),
        startUtf16: i,
        endUtf16: j,
      });
      i = j;
    }
  }
  return tokens;
}

function renderGraphemeSpan(
  grapheme: string,
  globalIndex: number,
  key: string,
  isStamped: boolean
) {
  const isStruck = grapheme.includes('\u0336');
  const cleanDisplay = isStruck ? grapheme.replace(/\u0336/g, '') : grapheme;
  const jitter = getCharJitter(cleanDisplay, globalIndex);

  return (
    <span
      key={key}
      data-testid="mirror-glyph"
      className={[
        styles.glyph,
        isStamped ? styles.justStamped : '',
        isStruck ? styles.struckGlyph : '',
        !isStruck && jitter.heavyInk ? styles.heavyInk : '',
        !isStruck && jitter.doubleStrike ? styles.doubleStrike : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        transform:
          jitter.offsetX !== 0 || jitter.offsetY !== 0 || jitter.rotateDeg !== 0
            ? `translate3d(${jitter.offsetX}px, ${jitter.offsetY}px, 0) rotate(${jitter.rotateDeg}deg)`
            : undefined,
        opacity: isStruck ? undefined : jitter.opacity,
      }}
    >
      {cleanDisplay}
    </span>
  );
}

export const MirroredText = memo(function MirroredText({
  text,
  caretIndex,
  stampedUtf16Index = null,
  isFocused,
  fontSize,
  ribbonColor,
  caretRef,
}: MirroredTextProps) {
  const tokens = useMemo(() => tokenizeLineAware(text), [text]);

  const sizeClass =
    fontSize === 'S'
      ? styles.sizeS
      : fontSize === 'L'
        ? styles.sizeL
        : styles.sizeM;

  const ribbonCssColor =
    ribbonColor === 'red' ? 'var(--paper-ribbon-red)' : 'var(--paper-ink-primary)';

  const caretNode = (
    <span
      ref={caretRef}
      className={[styles.caretAnchor, isFocused ? styles.caretFocused : '']
        .filter(Boolean)
        .join(' ')}
    >
      <span className={styles.caretBar} />
    </span>
  );

  let caretPlaced = false;
  let globalGraphemeIndex = 0;

  const renderedTokens = tokens.map((token, tokenIdx) => {
    const caretInsideToken =
      !caretPlaced &&
      caretIndex >= token.startUtf16 &&
      caretIndex < token.endUtf16;

    if (token.kind === 'newline') {
      if (caretInsideToken) {
        caretPlaced = true;
        return (
          <Fragment key={`nl-${tokenIdx}`}>
            {caretNode}
            {'\n'}
          </Fragment>
        );
      }
      globalGraphemeIndex += 1;
      return <Fragment key={`nl-${tokenIdx}`}>{'\n'}</Fragment>;
    }

    if (token.kind === 'space') {
      if (caretInsideToken) {
        const offset = caretIndex - token.startUtf16;
        caretPlaced = true;
        return (
          <Fragment key={`sp-${tokenIdx}`}>
            {token.text.slice(0, offset)}
            {caretNode}
            {token.text.slice(offset)}
          </Fragment>
        );
      }
      globalGraphemeIndex += token.text.length;
      return <Fragment key={`sp-${tokenIdx}`}>{token.text}</Fragment>;
    }

    // Word token
    const graphemes = splitGraphemes(token.text);
    const keepTogether = graphemes.length <= 24;
    let utf16Cursor = token.startUtf16;

    const children = graphemes.map((g, gIdx) => {
      const start = utf16Cursor;
      utf16Cursor += g.length;
      const showCaretBefore = !caretPlaced && caretIndex <= start;
      if (showCaretBefore) {
        caretPlaced = true;
      }
      const isStamped =
        stampedUtf16Index !== null &&
        stampedUtf16Index >= start &&
        stampedUtf16Index < utf16Cursor;
      const currentIndex = globalGraphemeIndex++;
      return (
        <Fragment key={`g-${tokenIdx}-${gIdx}`}>
          {showCaretBefore ? caretNode : null}
          {renderGraphemeSpan(
            g,
            currentIndex,
            `s-${tokenIdx}-${gIdx}`,
            isStamped
          )}
        </Fragment>
      );
    });

    if (keepTogether) {
      return (
        <span key={`w-${tokenIdx}`} className={styles.wordCluster}>
          {children}
        </span>
      );
    }

    return <Fragment key={`w-${tokenIdx}`}>{children}</Fragment>;
  });

  const endsWithNewline = text.endsWith('\n') || text.length === 0;

  return (
    <div
      className={[styles.mirrorRoot, sizeClass].join(' ')}
      style={{ ['--ribbon-ink' as string]: ribbonCssColor }}
      aria-hidden="true"
    >
      {renderedTokens}
      {!caretPlaced ? caretNode : null}
      {endsWithNewline ? <span className={styles.trailingLine}>{'\u200b'}</span> : null}
    </div>
  );
});

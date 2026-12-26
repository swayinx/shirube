import type { HTMLAttributes, ReactNode } from 'react';

export const JP_SEGMENT_RE =
  /([\u3000-\u303f\u3040-\u309f\u30a0-\u30ff\u3400-\u4dbf\u4e00-\u9faf\uf900-\ufaff\uff01-\uff60]+)/g;
export const JP_CHAR_TEST_RE =
  /[\u3000-\u303f\u3040-\u309f\u30a0-\u30ff\u3400-\u4dbf\u4e00-\u9faf\uf900-\ufaff\uff01-\uff60]/;

export interface JpProps extends HTMLAttributes<HTMLElement> {
  as?: 'span' | 'div' | 'strong' | 'p' | 'h1' | 'h2';
  children: ReactNode;
}

/**
 * Componente obligatorio para todo texto japonés en la interfaz (DESIGN.md A4).
 * Fija lang="ja" y la familia tipográfica japonesa (--f-jp).
 */
export function Jp({ as: Tag = 'span', className = '', children, ...rest }: JpProps) {
  return (
    <Tag lang="ja" className={`font-jp ${className}`.trim()} {...rest}>
      {children}
    </Tag>
  );
}

/**
 * Divide un texto mixto español/japonés envolviendo cada tramo CJK (incluyendo
 * puntuación CJK, iteración 々, onda 〜 y formas de ancho completo) en <Jp>.
 */
export function renderMixedJpText(text: string): ReactNode[] {
  return text.split(JP_SEGMENT_RE).map((part, idx) => {
    if (JP_CHAR_TEST_RE.test(part)) {
      return <Jp key={idx}>{part}</Jp>;
    }
    return <span key={idx}>{part}</span>;
  });
}

export default Jp;

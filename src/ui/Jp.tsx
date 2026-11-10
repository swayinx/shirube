import type { HTMLAttributes, ReactNode } from 'react';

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

export default Jp;

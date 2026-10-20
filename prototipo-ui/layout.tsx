import type { ReactNode } from 'react';

export function Card({title,children,className=''}:{title?:string;children:ReactNode;className?:string}) {
  return <section className={`card ${className}`}>{title&&<div className="card-header"><h2 className="card-title">{title}</h2></div>}<div className="card-body">{children}</div></section>;
}

export function Title({label,title,children}:{label:string;title:string;children?:ReactNode}) {
  return <div className="page-heading"><div><p className="page-pretitle">{label}</p><h1 className="page-title" tabIndex={-1}>{title}</h1></div>{children}</div>;
}

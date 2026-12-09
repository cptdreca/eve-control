import type {ReactNode} from 'react';

// Native disclosure keeps children mounted, preserving forms and background refresh.
export function CollapsiblePanel({title, id, children}: {title: string; id?: string; children: ReactNode}) {
  return <details className="collapsible-panel" id={id}>
    <summary><span>{title}</span><span className="panel-toggle" aria-hidden="true"><span className="panel-open-label">Aufklappen ＋</span><span className="panel-close-label">Zuklappen −</span></span></summary>
    <div className="panel-content">{children}</div>
  </details>;
}

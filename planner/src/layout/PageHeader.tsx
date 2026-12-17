import { PanelLeft } from 'lucide-react';
import { useContext, type ReactNode } from 'react';
import { SidebarContext } from './sidebarContext';

interface Props {
  title: string;
  /** One line under the title: what the page is for, or a status. */
  subtitle?: ReactNode;
  /** Controls on the right. */
  children?: ReactNode;
}

export function PageHeader({ title, subtitle, children }: Props) {
  const sidebar = useContext(SidebarContext);
  return (
    <header className="page-head">
      {!sidebar.open && (
        <button type="button" className="icon-btn" onClick={sidebar.show} title="Show the sidebar" aria-label="Show the sidebar">
          <PanelLeft size={18} />
        </button>
      )}
      <div className="page-title">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}

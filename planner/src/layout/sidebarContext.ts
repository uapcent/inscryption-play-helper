import { createContext } from 'react';

/** Lets a page show the "open sidebar" button when the sidebar is hidden. */
export const SidebarContext = createContext<{ open: boolean; show: () => void }>({ open: true, show: () => {} });

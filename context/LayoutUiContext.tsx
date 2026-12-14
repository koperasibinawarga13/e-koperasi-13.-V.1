import React, { createContext, useContext } from 'react';

interface LayoutUiContextValue {
  toggleSidebar: () => void;
}

const LayoutUiContext = createContext<LayoutUiContextValue | null>(null);

export const LayoutUiProvider: React.FC<{
  value: LayoutUiContextValue;
  children: React.ReactNode;
}> = ({ value, children }) => (
  <LayoutUiContext.Provider value={value}>{children}</LayoutUiContext.Provider>
);

export const useLayoutUi = () => useContext(LayoutUiContext);

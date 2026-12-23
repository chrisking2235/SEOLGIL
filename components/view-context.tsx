"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type ActiveView = "home" | "piece" | "purchase" | "story" | "lookup" | "support";

interface ViewContextValue {
  activeView: ActiveView;
  openView: (view: ActiveView) => void;
  goHome: () => void;
}

const ViewContext = createContext<ViewContextValue>({
  activeView: "home",
  openView: () => {},
  goHome: () => {},
});

export function ViewProvider({ children }: { children: React.ReactNode }) {
  const [activeView, setActiveView] = useState<ActiveView>("home");

  const openView = useCallback((view: ActiveView) => {
    setActiveView(view);
  }, []);

  const goHome = useCallback(() => {
    setActiveView("home");
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveView("home");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <ViewContext.Provider value={{ activeView, openView, goHome }}>
      {children}
    </ViewContext.Provider>
  );
}

export function useViewNav() {
  return useContext(ViewContext);
}

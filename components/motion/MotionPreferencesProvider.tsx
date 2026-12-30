"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { MotionConfig } from "motion/react";

interface MotionPreferencesContextValue {
  animationsEnabled: boolean;
  setAnimationsEnabled: (enabled: boolean) => void;
  toggleAnimations: () => void;
}

const MotionPreferencesContext = createContext<MotionPreferencesContextValue>({
  animationsEnabled: true,
  setAnimationsEnabled: () => {},
  toggleAnimations: () => {},
});

export function MotionPreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [animationsEnabled, setAnimationsEnabledState] = useState(true);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem("deskmate-animations");
        if (saved === "off") {
          setAnimationsEnabledState(false);
        } else if (saved === "on") {
          setAnimationsEnabledState(true);
        }
      } catch {
        // Ignore storage access errors
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const setAnimationsEnabled = (enabled: boolean) => {
    setAnimationsEnabledState(enabled);
    try {
      window.localStorage.setItem("deskmate-animations", enabled ? "on" : "off");
    } catch {
      // Ignore storage access errors
    }
  };

  const toggleAnimations = () => setAnimationsEnabled(!animationsEnabled);

  return (
    <MotionPreferencesContext.Provider
      value={{ animationsEnabled, setAnimationsEnabled, toggleAnimations }}
    >
      <MotionConfig reducedMotion={animationsEnabled ? "user" : "always"}>
        {children}
      </MotionConfig>
    </MotionPreferencesContext.Provider>
  );
}

export function useMotionPreferences() {
  return useContext(MotionPreferencesContext);
}

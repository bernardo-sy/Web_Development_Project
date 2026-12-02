import { createContext, useContext, useLayoutEffect, useState } from "react";
 
const KEY = "pm-theme";
const THEMES = ["dark", "light", "colorblind"];
 
function getStoredTheme() {
  try {
    const saved = localStorage.getItem(KEY);
    return THEMES.includes(saved) ? saved : "dark";
  } catch {
    return "dark";
  }
}
 
const ThemeContext = createContext(null);
 
export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getStoredTheme);
 
  // Apply the theme to the whole page before it is painted
  useLayoutEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);
 
  function setTheme(next) {
    if (!THEMES.includes(next)) return;
    setThemeState(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // storage can be blocked; the theme still works for this visit
    }
  }
 
  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
 
export function useTheme() {
  return useContext(ThemeContext);
}
 
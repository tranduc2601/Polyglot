import { createContext, useContext } from "react";
import type { Locale, User } from "../../../packages/contracts/index.js";
import type { CopyKey } from "./i18n.js";
export type AppContextValue = {
  locale: Locale;
  t: (key: CopyKey) => string;
  user: User;
  updateUser: (user: User) => void;
  go: (path: string) => void;
  refresh: () => void;
  revision: number;
};
export const AppContext = createContext<AppContextValue | null>(null);
export const useApp = () => useContext(AppContext)!;

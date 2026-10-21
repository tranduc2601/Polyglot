import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { AppContext } from "../../../apps/web/src/context.js";
import { Practice } from "../../../apps/web/src/community.js";
import { api } from "../../../apps/web/src/api.js";
import { translator } from "../../../apps/web/src/i18n.js";
import type { User } from "../../../packages/contracts/index.js";
import "../../../apps/web/src/style.css";

function Fixture() {
  const [user, setUser] = useState<User | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    void api<User>("/me", "GET", undefined, controller.signal)
      .then(setUser)
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.code ?? "CONNECTION_FAILED");
      });
    return () => controller.abort();
  }, []);
  if (!user)
    return error ? <p role="alert">{error}</p> : <p role="status">Loading</p>;
  const locale =
    user.uiLocale === "vi" || user.uiLocale === "zh" ? user.uiLocale : "en";
  return (
    <AppContext.Provider
      value={{
        user,
        locale,
        t: translator(locale),
        updateUser: setUser,
        go: () => {},
        refresh: () => {},
        revision: 0,
      }}
    >
      <main>
        <Practice key={user.id} />
      </main>
    </AppContext.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<Fixture />);

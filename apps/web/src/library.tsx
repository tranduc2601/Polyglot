import { useEffect, useState } from "react";
import { api, useData } from "./api.js";
import { useApp } from "./context.js";
import { PageHeader, Alert, Badge, Empty, LoadState } from "./ui.js";
type Resource = {
  id: string;
  title: string;
  source: string;
  license: string;
  url: string;
};
export function Library() {
  const { t } = useApp();
  const [query, setQuery] = useState(""),
    [language, setLanguage] = useState("en"),
    [remote, setRemote] = useState(false),
    [results, setResults] = useState<Resource[]>([]),
    [status, setStatus] = useState(""),
    [error, setError] = useState(""),
    [revision, setRevision] = useState(0),
    [busy, setBusy] = useState(false);
  const saved = useData<{ id: string; metadata: Resource }[]>(
    "/library",
    revision,
  );
  async function search() {
    setBusy(true);
    setError("");
    try {
      const result = await api<{ resources: Resource[]; remoteStatus: string }>(
        `/library/search?query=${encodeURIComponent(query)}&language=${language}&remote=${remote}`,
      );
      setResults(result.resources);
      setStatus(result.remoteStatus);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void search();
  }, [language]);
  return (
    <>
      <PageHeader title={t("library")} description={t("notes")} />
      <form
        className="search-bar"
        onSubmit={(e) => {
          e.preventDefault();
          void search();
        }}
      >
        <input
          aria-label={t("search")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label={t("language")}
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
        >
          <option value="en">English</option>
          <option value="zh">中文</option>
        </select>
        <button className="primary" disabled={busy}>
          {busy ? t("loading") : t("search")}
        </button>
      </form>
      <label className="check-label">
        <input
          type="checkbox"
          checked={remote}
          onChange={(e) => setRemote(e.target.checked)}
        />
        {t("remoteSearch")}
      </label>
      <Alert>
        {error || (status === "unavailable" ? t("searchUnavailable") : "")}
      </Alert>
      <div className="resource-grid">
        {results.map((r) => (
          <article className="card" key={r.id}>
            <Badge>{r.source}</Badge>
            <h3>{r.title}</h3>
            <p className="muted">{r.license}</p>
            {r.url && (
              <a href={r.url} target="_blank" rel="noreferrer">
                Source ↗
              </a>
            )}
            <button
              onClick={() =>
                void api("/library/save", "POST", { resourceId: r.id })
                  .then(() => setRevision((n) => n + 1))
                  .catch((e) => setError(e.message))
              }
            >
              {t("save")}
            </button>
          </article>
        ))}
      </div>
      <h2>{t("saved")}</h2>
      <LoadState {...saved} />
      {saved.data?.length ? (
        saved.data.map((r) => (
          <div className="saved-row" key={r.id}>
            <h3>{r.metadata.title}</h3>
            <button
              onClick={() =>
                void api<{ filename: string; content: string }>(
                  `/library/${r.id}/download`,
                )
                  .then((d) => {
                    const url = URL.createObjectURL(
                        new Blob([d.content], {
                          type: "text/plain;charset=utf-8",
                        }),
                      ),
                      anchor = document.createElement("a");
                    anchor.href = url;
                    anchor.download = d.filename;
                    anchor.click();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                  })
                  .catch((e) => setError(e.message))
              }
            >
              {t("download")}
            </button>
            <button
              onClick={() =>
                void api(`/library/${r.id}`, "DELETE")
                  .then(() => setRevision((n) => n + 1))
                  .catch((e) => setError(e.message))
              }
            >
              {t("remove")}
            </button>
          </div>
        ))
      ) : (
        <Empty>{t("noSaved")}</Empty>
      )}
    </>
  );
}

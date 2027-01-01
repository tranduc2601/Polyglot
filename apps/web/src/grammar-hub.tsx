import React, { useEffect, useId, useMemo, useState } from "react";
import type {
  GrammarLanguage,
  GrammarLevel,
  GrammarPoint,
} from "../../../packages/contracts/grammar.js";
import type { Locale } from "../../../packages/contracts/index.js";
import { getGrammarPoint, getGrammarPoints } from "./api.js";
import { AppIcon } from "./app-icons.js";
import { useApp } from "./context.js";
import { GrammarSpotlightCard } from "./grammar-spotlight.js";
import { Alert, Badge, Empty, LoadState, PageHeader } from "./ui.js";

const LEVEL_ORDER: readonly GrammarLevel[] = [
  "A0",
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
  "HSK0",
  "HSK1",
  "HSK2",
  "HSK3",
  "HSK4",
  "HSK5",
  "HSK6",
  "HSK7-9",
];

export function GrammarHubView({
  points,
  selectedPoint,
  locale,
  loading = false,
  error = "",
  onRetry,
  onSelectPoint,
  onOpenLesson,
}: {
  points: readonly GrammarPoint[];
  selectedPoint: GrammarPoint | null;
  locale: Locale;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  onSelectPoint: (point: GrammarPoint | null) => void;
  onOpenLesson: (lessonId: string) => void;
}) {
  const searchId = useId();
  const [langFilter, setLangFilter] = useState<"all" | GrammarLanguage>("all");
  const [levelFilter, setLevelFilter] = useState<"all" | GrammarLevel>("all");
  const [query, setQuery] = useState("");

  const availableLevels = useMemo(() => {
    const present = new Set<GrammarLevel>();
    for (const pt of points) {
      if (langFilter === "all" || pt.language === langFilter) {
        present.add(pt.level);
      }
    }
    return LEVEL_ORDER.filter((lvl) => present.has(lvl));
  }, [points, langFilter]);

  const effectiveLevel =
    levelFilter !== "all" && availableLevels.includes(levelFilter)
      ? levelFilter
      : "all";

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return points.filter((pt) => {
      if (langFilter !== "all" && pt.language !== langFilter) return false;
      if (effectiveLevel !== "all" && pt.level !== effectiveLevel) return false;
      if (!needle) return true;
      return (
        pt.pattern.toLowerCase().includes(needle) ||
        pt.formula.toLowerCase().includes(needle) ||
        pt.level.toLowerCase().includes(needle) ||
        pt.explanation[locale].toLowerCase().includes(needle) ||
        pt.explanation.en.toLowerCase().includes(needle) ||
        pt.examples.some((ex) => ex.target.toLowerCase().includes(needle))
      );
    });
  }, [points, langFilter, effectiveLevel, query, locale]);

  const hubTitle =
    locale === "vi"
      ? "Trung tâm Ngữ pháp"
      : locale === "zh"
        ? "语法中心"
        : "Grammar Hub";
  const hubDesc =
    locale === "vi"
      ? "Công thức cốt lõi, đối chiếu lỗi sai và bài tập ngắn cho Tiếng Anh & Tiếng Trung."
      : locale === "zh"
        ? "英汉核心句型公式、正误对照与互动微练习。"
        : "Core sentence formulas, Wrong vs Right contrasts, and interactive mini-drills for English & Mandarin.";
  const searchPlaceholder =
    locale === "vi"
      ? "Tìm mẫu câu, công thức, cấp độ..."
      : locale === "zh"
        ? "搜索句型、公式或等级..."
        : "Search patterns, formulas, levels...";

  return (
    <div className="grammar-hub-shell" data-testid="grammar-hub-page">
      <PageHeader title={hubTitle} description={hubDesc}>
        <Badge>
          <span data-testid="grammar-hub-count">
            {`${points.length} ${locale === "vi" ? "mẫu" : locale === "zh" ? "个语法点" : "patterns"}`}
          </span>
        </Badge>
      </PageHeader>

      <LoadState loading={loading} error="" />
      {error && (
        <div className="grammar-hub-error-bar" data-testid="grammar-hub-error-bar">
          <Alert>{error}</Alert>
          <button
            type="button"
            className="secondary-btn"
            data-testid="grammar-hub-retry"
            onClick={() => onRetry?.()}
          >
            <AppIcon name="refresh" size={15} />
            <span>
              {locale === "vi" ? "Thử lại" : locale === "zh" ? "重试" : "Retry"}
            </span>
          </button>
        </div>
      )}

      {selectedPoint ? (
        <div className="grammar-detail-view" data-testid="grammar-detail-view">
          <div className="grammar-detail-nav">
            <button
              type="button"
              className="secondary-btn"
              data-testid="grammar-detail-back"
              onClick={() => onSelectPoint(null)}
            >
              <AppIcon name="arrow-left" size={15} />
              <span>
                {locale === "vi"
                  ? "Quay lại danh sách ngữ pháp"
                  : locale === "zh"
                    ? "返回语法列表"
                    : "Back to Grammar Hub"}
              </span>
            </button>
          </div>
          <GrammarSpotlightCard
            point={selectedPoint}
            locale={locale}
            showBreakdown
            onOpenLesson={onOpenLesson}
          />
        </div>
      ) : (
        <>
          <section
            className="focus-toolbar-bar grammar-hub-toolbar"
            data-testid="grammar-hub-toolbar"
          >
            <div className="grammar-toolbar-top-row">
              <div className="grammar-lang-switcher" role="group" aria-label={locale === "vi" ? "Ngôn ngữ ngữ pháp" : locale === "zh" ? "语法语言" : "Grammar language"}>
                <button
                  type="button"
                  className={`mini-pill ${langFilter === "all" ? "active" : ""}`}
                  data-testid="grammar-lang-all"
                  aria-pressed={langFilter === "all"}
                  onClick={() => {
                    setLangFilter("all");
                    setLevelFilter("all");
                  }}
                >
                  {locale === "vi" ? "Tất cả" : locale === "zh" ? "全部" : "All"}
                </button>
                <button
                  type="button"
                  className={`mini-pill ${langFilter === "en" ? "active" : ""}`}
                  data-testid="grammar-lang-en"
                  aria-pressed={langFilter === "en"}
                  onClick={() => {
                    setLangFilter("en");
                    setLevelFilter("all");
                  }}
                >
                  English
                </button>
                <button
                  type="button"
                  className={`mini-pill ${langFilter === "zh" ? "active" : ""}`}
                  data-testid="grammar-lang-zh"
                  aria-pressed={langFilter === "zh"}
                  onClick={() => {
                    setLangFilter("zh");
                    setLevelFilter("all");
                  }}
                >
                  中文
                </button>
              </div>

              <div className="grammar-search-box">
                <label htmlFor={searchId} className="visually-hidden">
                  {searchPlaceholder}
                </label>
                <AppIcon name="search" size={16} />
                <input
                  id={searchId}
                  name="grammarSearch"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  data-testid="grammar-hub-search"
                />
              </div>
            </div>

            <div className="grammar-level-pills" role="group" aria-label={locale === "vi" ? "Lọc cấp độ" : locale === "zh" ? "按等级筛选" : "Filter by level"}>
              <button
                type="button"
                className={`mini-pill ${effectiveLevel === "all" ? "active" : ""}`}
                data-testid="grammar-level-all"
                aria-pressed={effectiveLevel === "all"}
                onClick={() => setLevelFilter("all")}
              >
                {locale === "vi" ? "Mọi cấp" : locale === "zh" ? "全部等级" : "All levels"}
              </button>
              {availableLevels.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`mini-pill ${effectiveLevel === lvl ? "active" : ""}`}
                  data-testid={`grammar-level-${lvl}`}
                  aria-pressed={effectiveLevel === lvl}
                  onClick={() => setLevelFilter(lvl)}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </section>

          {!loading && filtered.length === 0 ? (
            <Empty>
              {locale === "vi"
                ? "Không tìm thấy mẫu ngữ pháp phù hợp."
                : locale === "zh"
                  ? "未找到匹配的语法点。"
                  : "No matching grammar patterns found."}
            </Empty>
          ) : (
            <div className="grammar-hub-grid" data-testid="grammar-hub-grid">
              {filtered.map((pt) => (
                <button
                  key={pt.id}
                  type="button"
                  className="card grammar-hub-card"
                  data-testid="grammar-hub-card"
                  data-grammar-id={pt.id}
                  onClick={() => onSelectPoint(pt)}
                >
                  <div className="grammar-hub-card-top">
                    <Badge>{pt.language.toUpperCase()}</Badge>
                    <Badge>{pt.level}</Badge>
                    <span className="grammar-hub-drill-count">
                      {pt.microDrills.length}{" "}
                      {locale === "vi" ? "bài tập" : locale === "zh" ? "练习" : "drills"}
                    </span>
                  </div>
                  <h2 className="grammar-hub-card-title">{pt.pattern}</h2>
                  <code className="grammar-hub-card-formula">{pt.formula}</code>
                  <p className="grammar-hub-card-desc">{pt.explanation[locale]}</p>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function GrammarHub({ id }: { id?: string }) {
  const { locale, go } = useApp();
  const [points, setPoints] = useState<GrammarPoint[]>([]);
  const [detail, setDetail] = useState<GrammarPoint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadRev, setReloadRev] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    getGrammarPoints(undefined, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setPoints(Array.isArray(res.items) ? res.items : []);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Failed to load grammar");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadRev]);

  useEffect(() => {
    if (!id) {
      setDetail(null);
      return;
    }
    const existing = points.find((pt) => pt.id === id);
    if (existing) {
      setDetail(existing);
      return;
    }
    const controller = new AbortController();
    getGrammarPoint(id, controller.signal)
      .then((pt) => {
        if (!controller.signal.aborted) setDetail(pt);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Grammar point not found");
        }
      });
    return () => controller.abort();
  }, [id, points]);

  return (
    <GrammarHubView
      points={points}
      selectedPoint={detail}
      locale={locale}
      loading={loading}
      error={error}
      onRetry={() => setReloadRev((n) => n + 1)}
      onSelectPoint={(pt) => {
        if (pt) {
          setDetail(pt);
          go(`grammar/${pt.id}`);
        } else {
          setDetail(null);
          go("grammar");
        }
      }}
      onOpenLesson={(lessonId) => go(`lesson/${lessonId}`)}
    />
  );
}

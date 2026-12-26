import { useEffect, useState } from "react";
import type {
  Enrollment,
  Lesson,
  Locale,
} from "../../../packages/contracts/index.js";
import type { AssistantScope } from "../../../packages/contracts/assistant.js";
import { api, type DisplayError } from "./api.js";
import { StudyAssistant } from "./lesson-assistant.js";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VAULT_ID_RE = /^vault-[a-f0-9]{24}$/;

function routeScope(path: string): AssistantScope | null {
  const [page, id] = path.split("/");
  if (page === "lesson" && id) return null;
  if (page === "courses" && id)
    return { kind: "course", courseId: id, releaseId: "current" };
  if (page === "library" && id) {
    if (UUID_RE.test(id))
      return { kind: "ownedResource", resourceId: id, revision: "current" };
    if (VAULT_ID_RE.test(id))
      return { kind: "vaultResource", resourceId: id, revision: "current" };
    return { kind: "product" };
  }
  return { kind: "product" };
}
export function GlobalAssistant({
  path,
  locale,
}: {
  path: string;
  locale: Locale;
}) {
  const [scope, setScope] = useState<AssistantScope | null>(() =>
    routeScope(path),
  );
  const [explanation, setExplanation] = useState(locale),
    [error, setError] = useState<DisplayError>("");
  const [page, id] = path.split("/");
  useEffect(() => {
    setScope(routeScope(path));
    setError("");
  }, [path]);
  useEffect(() => {
    setExplanation(locale);
  }, [path, locale]);
  useEffect(() => {
    if (page !== "lesson" || !id) return;
    const controller = new AbortController();
    Promise.all([
      api<Lesson>(
        `/lessons/${encodeURIComponent(id)}`,
        "GET",
        undefined,
        controller.signal,
      ),
      api<Enrollment[]>("/enrollments", "GET", undefined, controller.signal),
    ])
      .then(([lesson, enrollments]) => {
        if (controller.signal.aborted) return;
        setScope({
          kind: "lesson",
          lessonId: lesson.id,
          version: lesson.version,
        });
        const preferred = enrollments.find(
          (e) => e.courseId === lesson.courseId,
        )?.explanationLocale;
        if (preferred === "vi" || preferred === "en" || preferred === "zh")
          setExplanation(preferred);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error);
      });
    return () => controller.abort();
  }, [page, id]);
  if (page === "checkpoint") return null;
  return (
    <StudyAssistant
      scope={scope}
      explanation={explanation}
      locale={locale}
      lessonMode={page === "lesson"}
      locked={page === "placement"}
      contextError={error}
      initialOpen={page === "library" && !!id}
    />
  );
}

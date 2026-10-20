import { useState } from "react";
import { createRoot } from "react-dom/client";
import { AppContext } from "../../../apps/web/src/context.js";
import { LessonPage } from "../../../apps/web/src/lesson.js";
import { CourseCheckpointPage } from "../../../apps/web/src/course-checkpoint.js";
import { ExamReviewPanel } from "../../../apps/web/src/exam-review.js";
import { AdminObservationReviews } from "../../../apps/web/src/admin-exam-reviews.js";
import { History, Dashboard, CoursePage } from "../../../apps/web/src/study.js";
import { translator } from "../../../apps/web/src/i18n.js";
import type { Locale, User } from "../../../packages/contracts/index.js";
import "../../../apps/web/src/style.css";
const lessonId =
  new URLSearchParams(window.location.search).get("lesson") ?? "zh-unit";
function Fixture() {
  const [locale, setLocale] = useState<Locale>("en"),
    [owner, setOwner] = useState("one"),
    [destination, setDestination] = useState(""),
    [revision, setRevision] = useState(0);
  const user: User = {
    id: owner,
    name: owner,
    email: `${owner}@example.invalid`,
    role:
      new URLSearchParams(window.location.search).get("view") === "review-admin"
        ? "admin"
        : "learner",
    uiLocale: locale,
    timezone: "Asia/Saigon",
    ageAssurance: "unverified",
    dateOfBirth: "2000-01-01",
  };
  return (
    <AppContext.Provider
      value={{
        user,
        locale,
        t: translator(locale),
        updateUser: () => {},
        go: setDestination,
        refresh: () => setRevision((n) => n + 1),
        revision,
      }}
    >
      <label>
        Fixture UI locale
        <select
          value={locale}
          onChange={(e) => setLocale(e.target.value as Locale)}
        >
          <option value="en">English</option>
          <option value="vi">Tiếng Việt</option>
          <option value="zh">中文</option>
        </select>
      </label>
      <label>
        Fixture account
        <select
          value={owner}
          onChange={(e) => {
            document.cookie = `fixtureOwner=${e.target.value}; path=/`;
            setOwner(e.target.value);
          }}
        >
          <option value="one">one</option>
          <option value="two">two</option>
        </select>
      </label>
      <output aria-label="Fixture destination">{destination}</output>
      <button onClick={() => setRevision((n) => n + 1)}>Fixture refresh</button>
      {new URLSearchParams(window.location.search).get("view") ===
      "review-admin" ? (
        <AdminObservationReviews />
      ) : new URLSearchParams(window.location.search).get("view") ===
        "review" ? (
        <ExamReviewPanel
          resourceId={new URLSearchParams(window.location.search).get(
            "resourceId",
          )!}
        />
      ) : new URLSearchParams(window.location.search).get("view") ===
        "checkpoint" ? (
        <CourseCheckpointPage courseId="test" />
      ) : new URLSearchParams(window.location.search).get("view") ===
        "course" ? (
        <CoursePage key={owner} id="test" />
      ) : new URLSearchParams(window.location.search).get("view") ===
        "history" ? (
        <History />
      ) : new URLSearchParams(window.location.search).get("view") ===
        "daily" ? (
        <Dashboard />
      ) : (
        <LessonPage
          key={owner}
          {...(new URLSearchParams(window.location.search).has("course")
            ? {
                courseId: new URLSearchParams(window.location.search).get(
                  "course",
                )!,
              }
            : { lessonId })}
        />
      )}
    </AppContext.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<Fixture />);

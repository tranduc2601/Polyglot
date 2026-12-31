import React, { Suspense, lazy } from "react";
import type { Locale, PresentationMode, User } from "../../../packages/contracts/index.js";
import type { LegalPageId } from "./legal-pages.js";
import { AppErrorBoundary } from "./error-boundary.js";
import { Alert } from "./ui.js";

const Dashboard = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./media-controls.css"),
    import("./study/dashboard-page.js"),
  ]).then(([, , m]) => ({ default: m.Dashboard })),
);
const Catalog = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./media-controls.css"),
    import("./study/catalog-page.js"),
  ]).then(([, , m]) => ({ default: m.Catalog })),
);
const CoursePage = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./exam-focus.css"),
    import("./media-controls.css"),
    import("./study/course-page.js"),
  ]).then(([, , , m]) => ({ default: m.CoursePage })),
);
const History = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./media-controls.css"),
    import("./study/history-page.js"),
  ]).then(([, , m]) => ({ default: m.History })),
);
const Settings = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./media-controls.css"),
    import("./study/settings-page.js"),
  ]).then(([, , m]) => ({ default: m.Settings })),
);
const DailyStudyPlan = lazy(() =>
  Promise.all([import("./learning-tools.css"), import("./daily-study-plan.js")]).then(
    ([, m]) => ({ default: m.DailyStudyPlan }),
  ),
);
const MistakeClinicPage = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./exam-focus.css"),
    import("./media-controls.css"),
    import("./mistake-clinic.js"),
  ]).then(([, , , m]) => ({ default: m.MistakeClinicPage })),
);
const MockExamCatalog = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./exam-focus.css"),
    import("./media-controls.css"),
    import("./mock-exams.js"),
  ]).then(([, , , m]) => ({ default: m.MockExamCatalog })),
);
const MockExamWorkspace = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./exam-focus.css"),
    import("./media-controls.css"),
    import("./mock-exams.js"),
  ]).then(([, , , m]) => ({ default: m.MockExamWorkspace })),
);
const LessonPage = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./media-controls.css"),
    import("./lesson.js"),
  ]).then(([, , m]) => ({ default: m.LessonPage })),
);
const CourseCheckpointPage = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./exam-focus.css"),
    import("./media-controls.css"),
    import("./course-checkpoint.js"),
  ]).then(([, , , m]) => ({
    default: m.CourseCheckpointPage,
  })),
);
const Practice = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./room-captions.css"),
    import("./media-controls.css"),
    import("./community.js"),
  ]).then(([, , , m]) => ({ default: m.Practice })),
);
const Rankings = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./media-controls.css"),
    import("./community.js"),
  ]).then(([, , m]) => ({ default: m.Rankings })),
);
const Workshop = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./workshop-route.css"),
    import("./media-controls.css"),
    import("./workshop.js"),
  ]).then(([, , , m]) => ({ default: m.Workshop })),
);
const Admin = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./admin-route.css"),
    import("./admin.js"),
  ]).then(([, , m]) => ({ default: m.Admin })),
);
const LegalPages = lazy(() =>
  import("./legal-pages.js").then((m) => ({ default: m.LegalPages })),
);
const GuestAccountGate = lazy(() =>
  import("./guest-mode.js").then((m) => ({ default: m.GuestAccountGate })),
);
const GuestUnsavedBanner = lazy(() =>
  import("./guest-mode.js").then((m) => ({ default: m.GuestUnsavedBanner })),
);
const GlobalAssistant = lazy(() =>
  import("./global-assistant.js").then((m) => ({ default: m.GlobalAssistant })),
);
const SpatialDock = lazy(() =>
  import("./spatial-dock.js").then((m) => ({ default: m.SpatialDock })),
);

export function WorkspaceGuestBanner({
  locale,
  onSignIn,
  onSignUp,
}: {
  locale: Locale;
  onSignIn: () => void;
  onSignUp: () => void;
}) {
  return (
    <Suspense fallback={null}>
      <GuestUnsavedBanner
        locale={locale}
        onSignIn={onSignIn}
        onSignUp={onSignUp}
      />
    </Suspense>
  );
}

export function WorkspaceRouteContent({
  user,
  page,
  routeId,
  path,
  locale,
  isGuestAllowed,
  notFound,
  go,
  openAuthRoute,
  handleLogout,
  onAccountDeleted,
}: {
  user: User | null;
  page: string;
  routeId?: string;
  path: string;
  locale: Locale;
  isGuestAllowed: boolean;
  notFound: React.ReactNode;
  go: (next: string) => void;
  openAuthRoute: (mode: "login" | "signup") => void;
  handleLogout: () => void;
  onAccountDeleted: () => void;
}) {
  if (!user) {
    if (!isGuestAllowed) {
      return (
        <GuestAccountGate
          locale={locale}
          route={page}
          onSignIn={() => openAuthRoute("login")}
          onSignUp={() => openAuthRoute("signup")}
          onBrowseCatalog={() => go("courses")}
          onOpenWorkshop={() => go("workshop")}
        />
      );
    }
    if (page === "courses") {
      return routeId ? (
        <CoursePage key={`guest:${routeId}`} id={routeId} />
      ) : (
        <Catalog key="guest" />
      );
    }
    if (page === "lesson") {
      return routeId ? <LessonPage key={`guest:${path}`} lessonId={routeId} /> : <>{notFound}</>;
    }
    if (page === "workshop") {
      return <Workshop />;
    }
    if (
      page === "privacy" ||
      page === "terms" ||
      page === "cookies" ||
      page === "credits"
    ) {
      return <LegalPages page={page as LegalPageId} locale={locale} />;
    }
    return <>{notFound}</>;
  }

  switch (page) {
    case "home":
    case "dashboard":
      return <Dashboard />;
    case "srs":
    case "study":
    case "study-plan":
    case "daily-study-plan":
      return <DailyStudyPlan key={user.id} isRoute />;
    case "clinic":
      return <MistakeClinicPage key={`${user.id}:${routeId ?? "all"}`} id={routeId} />;
    case "mock-exams":
      return <MockExamCatalog key={`${user.id}:${routeId ?? "all"}`} sourcePath={routeId} />;
    case "mock-attempt":
      return routeId ? <MockExamWorkspace key={`${user.id}:${routeId}`} id={routeId} /> : <>{notFound}</>;
    case "courses":
      return routeId ? (
        <CoursePage key={`${user.id}:${routeId}`} id={routeId} />
      ) : (
        <Catalog key={user.id} />
      );
    case "lesson":
      return routeId ? <LessonPage key={`${user.id}:${path}`} lessonId={routeId} /> : <>{notFound}</>;
    case "placement":
      return routeId ? <LessonPage key={`${user.id}:${path}`} courseId={routeId} /> : <>{notFound}</>;
    case "checkpoint":
      return routeId ? (
        <CourseCheckpointPage key={`${user.id}:${routeId}`} courseId={routeId} />
      ) : (
        <>{notFound}</>
      );
    case "practice":
      return <Practice />;
    case "workshop":
      return <Workshop />;
    case "history":
      return <History />;
    case "rankings":
      return <Rankings key={user.id} />;
    case "settings":
      return (
        <Settings
          onLogout={handleLogout}
          onAccountDeleted={onAccountDeleted}
        />
      );
    case "privacy":
    case "terms":
    case "cookies":
    case "credits":
      return <LegalPages page={page as LegalPageId} locale={locale} />;
    case "admin":
      return user.role === "learner" ? <Alert>403</Alert> : <Admin key={user.id} />;
    default:
      return <>{notFound}</>;
  }
}

export function WorkspaceAssistantDock({
  path,
  isGuest,
  locale,
  shellUserId,
  guestAssistant,
}: {
  path: string;
  isGuest: boolean;
  locale: Locale;
  shellUserId: string;
  guestAssistant: React.ReactNode;
}) {
  if (isGuest) return <>{guestAssistant}</>;
  return (
    <AppErrorBoundary locale={locale} resetKey={shellUserId} inline label="global-assistant">
      <Suspense fallback={null}>
        <GlobalAssistant
          key={shellUserId}
          path={path === "library/my-docs" ? "library" : path}
          locale={locale}
        />
      </Suspense>
    </AppErrorBoundary>
  );
}

export function WorkspaceOverlays({
  locale,
  examMode,
  studyFocus,
  isGuest,
  page,
  user,
  presentationMode,
  go,
  handleLogout,
  openAuthRoute,
}: {
  locale: Locale;
  examMode: boolean;
  studyFocus: boolean;
  isGuest: boolean;
  page: string;
  user: User | null;
  presentationMode: PresentationMode;
  go: (next: string) => void;
  handleLogout: () => void;
  openAuthRoute: (mode: "login" | "signup") => void;
}) {
  if (examMode || studyFocus || presentationMode !== "cinematic") return null;
  return (
    <Suspense fallback={null}>
      <SpatialDock
        page={page || "home"}
        go={go}
        user={user ?? undefined}
        onLogout={isGuest ? undefined : handleLogout}
        onOpenAuth={isGuest ? () => openAuthRoute("login") : undefined}
        locale={locale}
        presentationMode={presentationMode}
      />
    </Suspense>
  );
}

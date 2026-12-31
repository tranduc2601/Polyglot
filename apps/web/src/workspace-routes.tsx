import React, { Suspense, lazy } from "react";
import type { Locale, PresentationMode, User } from "../../../packages/contracts/index.js";
import type { CopyKey } from "./i18n.js";
import type { LegalPageId } from "./legal-pages.js";
import { AppErrorBoundary } from "./error-boundary.js";
import { Alert } from "./ui.js";
import { AppIcon } from "./app-icons.js";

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
const PetCompanionPage = lazy(() =>
  Promise.all([
    import("./learning-tools.css"),
    import("./pet-route.css"),
    import("./pet.js"),
  ]).then(([, , m]) => ({ default: m.PetCompanionPage })),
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
const FloatingGlassDock = lazy(() =>
  import("./floating-dock.js").then((m) => ({ default: m.FloatingGlassDock })),
);
const GlobalLookupPalette = lazy(() =>
  import("./global-lookup-palette.js").then((m) => ({
    default: m.GlobalLookupPalette,
  })),
);
const KeyboardShortcutsModal = lazy(() =>
  import("./shortcuts-modal.js").then((m) => ({
    default: m.KeyboardShortcutsModal,
  })),
);
const GuidedTour = lazy(() =>
  import("./guided-tour.js").then((m) => ({ default: m.GuidedTour })),
);
const SpatialPortalButton = lazy(() =>
  import("./spatial-portal.js").then((m) => ({
    default: m.SpatialPortalButton,
  })),
);
const SpatialDock = lazy(() =>
  import("./spatial-dock.js").then((m) => ({ default: m.SpatialDock })),
);

export function WorkspaceNotFound({
  locale,
  t,
  go,
}: {
  locale: Locale;
  t: (key: CopyKey) => string;
  go: (next: string) => void;
}) {
  return (
    <section className="not-found-stage" data-testid="route-not-found-stage">
      <div className="card not-found-card" data-testid="route-not-found-card" role="status">
        <div className="not-found-badge" aria-hidden="true">
          <AppIcon name="compass" size={18} strokeWidth={2} />
          <span>404</span>
        </div>
        <h1>
          {locale === "vi"
            ? "Không tìm thấy trang"
            : locale === "zh"
              ? "未找到页面"
              : "Page not found"}
        </h1>
        <p className="not-found-desc">
          {locale === "vi"
            ? "Liên kết này không tồn tại hoặc đã được thay đổi. Bạn có thể quay về trang chính hoặc khám phá danh sách khóa học."
            : locale === "zh"
              ? "该页面链接不存在或已变更。您可以返回首页或继续浏览全部课程。"
              : "This page does not exist or may have moved. Head back home or explore available courses."}
        </p>
        <div className="not-found-actions">
          <button
            type="button"
            className="primary"
            data-testid="not-found-home-btn"
            onClick={() => go("home")}
          >
            <AppIcon name="home" size={16} strokeWidth={2} aria-hidden="true" />
            <span>{t("home")}</span>
          </button>
          <button
            type="button"
            className="secondary"
            data-testid="not-found-courses-btn"
            onClick={() => go("courses")}
          >
            <AppIcon name="graduation-cap" size={16} strokeWidth={2} aria-hidden="true" />
            <span>{t("courses")}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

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
  t,
  go,
  openAuthRoute,
  handleLogout,
  handleAccountDeleted,
}: {
  user: User | null;
  page: string;
  routeId?: string;
  path: string;
  locale: Locale;
  isGuestAllowed: boolean;
  t: (key: CopyKey) => string;
  go: (next: string) => void;
  openAuthRoute: (mode: "login" | "signup") => void;
  handleLogout: () => void;
  handleAccountDeleted: () => void;
}) {
  const notFound = <WorkspaceNotFound locale={locale} t={t} go={go} />;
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
      return routeId ? <LessonPage key={`guest:${path}`} lessonId={routeId} /> : notFound;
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
    return notFound;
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
      return routeId ? <MockExamWorkspace key={`${user.id}:${routeId}`} id={routeId} /> : notFound;
    case "courses":
      return routeId ? (
        <CoursePage key={`${user.id}:${routeId}`} id={routeId} />
      ) : (
        <Catalog key={user.id} />
      );
    case "pet":
      return <PetCompanionPage key={user.id} />;
    case "lesson":
      return routeId ? <LessonPage key={`${user.id}:${path}`} lessonId={routeId} /> : notFound;
    case "placement":
      return routeId ? <LessonPage key={`${user.id}:${path}`} courseId={routeId} /> : notFound;
    case "checkpoint":
      return routeId ? (
        <CourseCheckpointPage key={`${user.id}:${routeId}`} courseId={routeId} />
      ) : (
        notFound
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
          onAccountDeleted={handleAccountDeleted}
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
      return notFound;
  }
}

export function WorkspaceAssistantDock({
  examMode,
  studyFocus,
  presentationMode,
  page,
  path,
  isGuest,
  locale,
  shellUserId,
  guestAssistant,
}: {
  examMode: boolean;
  studyFocus: boolean;
  presentationMode: PresentationMode;
  page: string;
  path: string;
  isGuest: boolean;
  locale: Locale;
  shellUserId: string;
  guestAssistant: React.ReactNode;
}) {
  if (examMode || studyFocus) return null;
  return (
    <div className="global-assistant-dock">
      {presentationMode === "cinematic" && page === "spatial-phonetics" && (
        <Suspense fallback={null}>
          <SpatialPortalButton className="spatial-portal-floating" />
        </Suspense>
      )}
      {isGuest ? (
        guestAssistant
      ) : (
        <AppErrorBoundary locale={locale} resetKey={shellUserId} inline label="global-assistant">
          <Suspense fallback={null}>
            <GlobalAssistant
              key={shellUserId}
              path={path === "library/my-docs" ? "library" : path}
              locale={locale}
            />
          </Suspense>
        </AppErrorBoundary>
      )}
    </div>
  );
}

export function WorkspaceOverlays({
  locale,
  examMode,
  studyFocus,
  isGuest,
  cookieAcknowledged,
  page,
  shellUser,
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
  cookieAcknowledged: boolean;
  page: string;
  shellUser: User;
  user: User | null;
  presentationMode: PresentationMode;
  go: (next: string) => void;
  handleLogout: () => void;
  openAuthRoute: (mode: "login" | "signup") => void;
}) {
  return (
    <>
      <AppErrorBoundary locale={locale} resetKey={shellUser.id} inline label="lookup-palette">
        <Suspense fallback={null}>
          <GlobalLookupPalette
            locale={locale}
            examMode={examMode}
            userId={shellUser.id}
            onNavigate={go}
          />
          <KeyboardShortcutsModal locale={locale} examMode={examMode} />
        </Suspense>
      </AppErrorBoundary>
      {!isGuest && !examMode && !studyFocus && cookieAcknowledged && (
        <AppErrorBoundary locale={locale} resetKey={shellUser.id} inline label="guided-tour">
          <Suspense fallback={null}>
            <GuidedTour
              userId={shellUser.id}
              page={page || "home"}
              locale={locale}
              examMode={examMode}
              studyFocus={studyFocus}
            />
          </Suspense>
        </AppErrorBoundary>
      )}
      {!examMode && !studyFocus && presentationMode === "basic" && (
        <Suspense fallback={null}>
          <FloatingGlassDock
            page={page || "home"}
            go={go}
            user={shellUser}
            isGuest={isGuest}
            onLogout={handleLogout}
            onOpenAuth={() => openAuthRoute("login")}
            locale={locale}
            onOpenLookup={() =>
              window.dispatchEvent(new CustomEvent("polyglot:open-lookup-palette"))
            }
          />
        </Suspense>
      )}
      {!examMode && !studyFocus && presentationMode === "cinematic" && (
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
      )}
    </>
  );
}

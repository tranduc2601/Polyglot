import { useApp } from "./context.js";
import { learnerCopy } from "./learner-copy.js";

export function CourseProgress({
  completed,
  total,
}: {
  completed: number;
  total: number;
}) {
  const { locale } = useApp();
  const copy = learnerCopy(locale);
  return (
    <div className="course-progress">
      <div>
        <span>{copy.progress}</span>
        <strong>
          {completed} / {total}
        </strong>
      </div>
      <progress
        aria-label={copy.progress}
        max={Math.max(1, total)}
        value={completed}
      />
    </div>
  );
}

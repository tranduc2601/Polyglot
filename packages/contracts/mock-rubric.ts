export interface MockRubricFeedback {
  taskId: string;
  prompt: string;
  learnerAnswer: string;
  basis: "rubric-keypoint-match";
  version: "transparent-rubric-v1";
  rankingEligible: false;
  score: null;
  acousticAssessment: false;
  referenceScope: "task-solution" | "form-notes" | "missing";
  referenceText?: string;
  length: { count: number; unit: "words" | "characters"; minimum: number | null; meetsMinimum: boolean | null };
  keypoints: { text: string; matched: boolean }[];
  criteria: {
    id: "task-fulfillment" | "lexical-precision" | "grammatical-structure" | "l1-interference";
    status: "observed" | "needs-review" | "self-check";
    evidence: string[];
  }[];
}

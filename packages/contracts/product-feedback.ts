export const feedbackCategories = [
  "bug",
  "suggestion",
  "content",
  "other",
] as const;
export const feedbackStatuses = ["new", "triaged", "closed"] as const;
export type FeedbackStatus = (typeof feedbackStatuses)[number];
export interface ProductFeedbackInput {
  requestId: string;
  category: (typeof feedbackCategories)[number];
  message: string;
  pageRef?: string;
}
export interface ProductFeedback {
  id: string;
  category: ProductFeedbackInput["category"];
  message: string;
  pageRef: string | null;
  status: FeedbackStatus;
  revision: number;
  createdAt: string;
}
export interface FeedbackPage {
  items: ProductFeedback[];
  nextCursor: string | null;
  page?: number;
  pageSize?: number;
  totalCount?: number;
  totalPages?: number;
}

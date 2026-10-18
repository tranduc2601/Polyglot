export type RankingDisplayMode = "named" | "anonymous";
export interface RankingPreferenceInput {
  optIn: boolean;
  displayName?: string;
  displayMode?: RankingDisplayMode;
  expectedRevision?: number;
}
export interface RankingPreference {
  optIn: boolean;
  displayName: string;
  displayMode: RankingDisplayMode;
  anonymousLabel: string | null;
  revision: number;
}

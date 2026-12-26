export declare const CONCURRENT_INDEX_GROUPS: Record<
  "identity" | "learning" | "community" | "tutor",
  string[]
>;

export declare const HOT_TABLE_STORAGE_TUNING: Array<{
  service: "identity" | "learning" | "community" | "tutor";
  table: string;
  sql: string;
}>;

import type { ChildProcess } from "node:child_process";
export declare const localTutorModel: string;
export declare const localTutorDigest: string;
export declare const localTutorUrl: string;
export declare function startLocalTutor(
  env: NodeJS.ProcessEnv,
  registerChild: (child: ChildProcess) => unknown,
): Promise<void>;

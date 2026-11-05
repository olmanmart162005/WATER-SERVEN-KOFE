export function databaseTarget(env: NodeJS.ProcessEnv): { environment: string; pooledKey: string; directKey: string };
export function databaseUrl(env: NodeJS.ProcessEnv, direct?: boolean, required?: boolean): string | undefined;

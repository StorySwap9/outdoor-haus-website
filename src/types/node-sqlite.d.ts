declare module "node:sqlite" {
  type SqlValue = string | number | bigint | Uint8Array | null;

  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    close(): void;
    prepare(sql: string): {
      all(...params: SqlValue[]): Record<string, unknown>[];
      get(...params: SqlValue[]): Record<string, unknown> | undefined;
      run(...params: SqlValue[]): { changes: number };
    };
  }
}

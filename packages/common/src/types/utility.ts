export type Result<T, E = Error> = {
  success: boolean;
  data?: T;
  error?: E;
};

export type AsyncResult<T, E = Error> = Promise<Result<T, E>>;

export type Nullable<T> = T | null;

export type Optional<T> = T | undefined;

export type Writeable<T> = { -readonly [P in keyof T]: T[P] };

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type KeysOfType<T, U> = {
  [K in keyof T]: T[K] extends U ? K : never;
}[keyof T];

export type UnionToIntersection<U> = (
  U extends any ? (k: U) => void : never
) extends (k: infer I) => void
  ? I
  : never;

export type AsyncFunction<T = void> = (...args: any[]) => Promise<T>;

export type Awaited<T> = T extends Promise<infer U> ? U : T;
import type { ReactNode } from "react";
import "./loading.css";

export type SkeletonProps = { lines?: number };

/** Holds the room of a text that is on its way. Says nothing by itself. */
export function Skeleton({ lines = 3 }: SkeletonProps) {
  return (
    <div className="skeleton" aria-hidden="true">
      {/* biome-ignore lint/suspicious/noArrayIndexKey: a line is its place */}
      {Array.from({ length: lines }, (_, index) => <i key={index} />)}
    </div>
  );
}

export type LoadingProps = SkeletonProps & { children: ReactNode };

/** Words first, then the lines. It is no live region: the page has one that stays mounted. */
export function Loading({ lines, children }: LoadingProps) {
  return (
    <div className="loading" aria-busy="true">
      <p>{children}</p>
      <Skeleton lines={lines} />
    </div>
  );
}

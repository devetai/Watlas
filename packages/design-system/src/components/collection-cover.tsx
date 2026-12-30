import type { ReactNode } from "react";
import type { FieldId } from "../primitives/sign";
import "./collection-cover.css";

export type CollectionCoverProps = {
  /** Field of most workflows: the color of a filled cover. */
  field?: FieldId;
  /** The full color of the field. The drawing inside then needs `on="field"`. */
  fill?: boolean;
  /** small and large in lists, band across the introduction of a field, auto on the page of a collection. */
  size?: "small" | "large" | "band" | "auto";
  /** Cover drawing. */
  children: ReactNode;
};

/** The ground under a cover drawing. */
export function CollectionCover({ field, fill, size = "small", children }: CollectionCoverProps) {
  return (
    <div className="collections-cover" data-field={field} data-fill={fill || undefined} data-size={size === "small" ? undefined : size}>
      {children}
    </div>
  );
}

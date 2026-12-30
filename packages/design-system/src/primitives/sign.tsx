import "./sign.css";

export type FieldId = "ai" | "development" | "content-creation";
export type SignProps = { field: FieldId };

/** Sign of a field in its color. The name of the field always stands beside it. */
export function Sign({ field }: SignProps) {
  return (
    <span className="sign" data-field={field} aria-hidden="true">
      {field === "ai" ? <span className="near"><b>~</b><b>~</b></span> : field === "development" ? "{ }" : "¶"}
    </span>
  );
}

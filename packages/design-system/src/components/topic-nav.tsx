import { VisuallyHidden } from "../primitives/visually-hidden";
import "./topic-nav.css";

export type TopicNavProps = {
  topics: readonly { href: string; name: string; count: string }[];
  /** Word after the number for screen readers: "workflows". */
  unit: string;
  /** Way to all of them. A phone shows it when there are more than eight. */
  all?: { href: string; label: string };
  large?: boolean;
};

/** Topics of a field, the largest first. The heading or the `nav` around it gives it a name. */
export function TopicNav({ topics, unit, all, large }: TopicNavProps) {
  return (
    <ul className="topic-nav" data-large={large || undefined}>
      {topics.map(topic => (
        <li key={topic.href}>
          <a href={topic.href}>
            {topic.name}
            <small><VisuallyHidden>, </VisuallyHidden>{topic.count}<VisuallyHidden> {unit}</VisuallyHidden></small>
          </a>
        </li>
      ))}
      {all && <li className="topic-all"><a href={all.href}>{all.label}</a></li>}
    </ul>
  );
}

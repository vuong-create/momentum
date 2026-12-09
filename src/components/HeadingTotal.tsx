import "./heading-total.css";

export default function HeadingTotal({ count, singular, plural }: {
  count: number | undefined;
  singular: string;
  plural: string;
}) {
  return <span className="heading-total" role="status" aria-atomic="true">
    {count !== undefined && <><strong>{count.toLocaleString()}</strong>{" "}{count === 1 ? singular : plural}</>}
  </span>;
}

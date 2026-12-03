// Reusable pill. tone = "positive" | "neutral" | "negative" | "default"
export default function Badge({ tone = "default", children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export const toneFor = (sentiment) =>
  ["positive", "negative", "neutral"].includes(sentiment) ? sentiment : "default";

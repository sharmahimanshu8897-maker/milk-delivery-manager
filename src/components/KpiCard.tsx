export default function KpiCard(props: {
  title: string;
  value: string;
  subtext?: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="text-sm font-medium text-zinc-900">{props.title}</div>
      <div className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900">
        {props.value}
      </div>
      {props.subtext ? (
        <div className="mt-1 text-xs text-zinc-900">{props.subtext}</div>
      ) : null}
    </div>
  );
}

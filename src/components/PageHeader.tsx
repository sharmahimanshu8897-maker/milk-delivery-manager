export default function PageHeader(props: {
  title: string;
  description?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 md:mb-6 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 md:text-2xl">
          {props.title}
        </h1>
        {props.description ? (
          <p className="mt-1 text-sm text-zinc-900">{props.description}</p>
        ) : null}
      </div>
      {props.right ? <div>{props.right}</div> : null}
    </div>
  );
}

"use client";

export default function Modal(props: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!props.open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
          <div className="text-sm font-semibold text-zinc-900">{props.title}</div>
          <button
            onClick={props.onClose}
            className="rounded-md px-2 py-1 text-sm text-zinc-900 hover:bg-zinc-100"
          >
            Close
          </button>
        </div>
        <div className="p-4">{props.children}</div>
      </div>
    </div>
  );
}

// O tom é o dado mais consultado no palco: sempre o mesmo selo, fácil de achar na linha.
export function SeloTom({ tom, grande = false }: { tom: string | null; grande?: boolean }) {
  if (!tom) return <span className="text-xs text-slate-400">tom ?</span>;
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-indigo-600 font-semibold text-white tabular-nums ${
        grande ? "h-10 min-w-10 px-2 text-lg" : "h-7 min-w-7 px-1.5 text-sm"
      }`}
      title={`Tom ${tom}`}
    >
      {tom}
    </span>
  );
}

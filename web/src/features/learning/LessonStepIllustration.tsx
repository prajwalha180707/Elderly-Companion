type Props = {
  number: number;
  instruction: string;
  label: string;
};

export function LessonStepIllustration({ number, instruction, label }: Props) {
  const focus = instruction.trim().split(/\s+/).slice(0, 4).join(' ');

  return (
    <figure
      role="img"
      aria-label={`${label}: ${instruction}`}
      className="m-0 flex min-h-40 flex-col justify-center gap-3 rounded-control border-2 border-line bg-brand-soft p-4"
    >
      <div className="flex items-center justify-center gap-5">
        <div className="relative flex h-28 w-20 shrink-0 items-center justify-center rounded-2xl border-4 border-brand bg-surface p-2">
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-lg border border-line p-2">
            <span className="h-1 w-6 rounded-full bg-muted" />
            <span className="h-1 w-10 rounded-full bg-line" />
            <span className="h-1 w-8 rounded-full bg-line" />
            <span className="absolute right-1 top-10 h-8 w-8 rounded-full border-4 border-accent bg-accent/20" />
          </div>
          <span className="absolute -left-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full border-2 border-brand bg-surface text-lg font-bold text-ink">
            {number}
          </span>
        </div>
        <div className="min-w-0 max-w-56">
          <span aria-hidden="true" className="text-3xl text-brand">↖</span>
          <p className="mt-1 break-words text-base font-bold text-ink">{focus}</p>
        </div>
      </div>
      <figcaption className="text-sm font-semibold text-muted">{label}</figcaption>
    </figure>
  );
}

interface StepHeaderProps {
  title: string;
  description: string;
  optional?: boolean;
}

export function StepHeader({ title, description, optional }: StepHeaderProps) {
  return (
    <header className="max-w-xl">
      <h2 className="display text-[2rem] text-ink sm:text-[2.5rem]">
        {title}
        {optional && (
          <span className="badge badge-neutral ml-3 align-middle font-sans text-xs tracking-normal">
            Opsional
          </span>
        )}
      </h2>
      <p className="mt-3 text-base leading-relaxed text-ink-muted">{description}</p>
    </header>
  );
}

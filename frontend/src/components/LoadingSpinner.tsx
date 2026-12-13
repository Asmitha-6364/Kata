interface LoadingSpinnerProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<LoadingSpinnerProps['size']>, string> = {
  sm: 'h-4 w-4 border-2',
  md: 'h-8 w-8 border-2',
  lg: 'h-12 w-12 border-[3px]',
};

export function LoadingSpinner({ label = 'Loading...', size = 'md' }: LoadingSpinnerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 py-8 text-slate-600"
    >
      <span
        className={`inline-block animate-spin rounded-full border-slate-200 border-t-indigo-600 ${SIZE_CLASSES[size]}`}
      />
      {label ? <span className="text-sm font-medium">{label}</span> : null}
    </div>
  );
}

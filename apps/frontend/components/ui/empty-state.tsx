interface EmptyStateProps {
  message: string;
  action?: { label: string; onClick: () => void };
}

export function EmptyState({ message, action }: EmptyStateProps) {
  return (
    <div className="text-center py-12">
      <p className="text-ink/40 text-sm">{message}</p>
      {action && (
        <button onClick={action.onClick} className="mt-3 text-sm text-accent font-medium hover:underline">
          {action.label}
        </button>
      )}
    </div>
  );
}

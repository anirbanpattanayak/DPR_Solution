export function FieldError({ children }: { children: string }) {
  return <p className="text-sm text-danger">{children}</p>;
}

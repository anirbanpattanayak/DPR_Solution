import Link from "next/link";

interface PolicyCardProps {
  id: string;
  name: string | null;
  module: string;
  action: string;
  effect: "ALLOW" | "DENY";
  category?: string | null;
  tags?: string[];
  version?: number;
  onDelete?: () => void;
}

export function PolicyCard({ id, name, module, action, effect, category, tags, version, onDelete }: PolicyCardProps) {
  return (
    <div className="bg-white border border-line rounded-lg p-4 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-medium text-sm">{name ?? `${module}.${action}`}</h3>
          <p className="text-xs font-mono text-ink/50 mt-0.5">{module}.{action}</p>
        </div>
        <span className={`px-2 py-0.5 rounded text-xs font-medium ${effect === "ALLOW" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
          {effect}
        </span>
      </div>
      {category && <span className="inline-block mt-2 text-xs bg-accentSoft text-accent px-2 py-0.5 rounded">{category}</span>}
      {tags && tags.length > 0 && (
        <div className="flex gap-1 mt-2 flex-wrap">
          {tags.map((t) => <span key={t} className="text-xs bg-gray-100 text-ink/60 px-1.5 py-0.5 rounded">{t}</span>)}
        </div>
      )}
      <div className="flex items-center justify-between mt-3 pt-2 border-t border-line">
        {version && <span className="text-xs text-ink/40">v{version}</span>}
        <div className="flex gap-2">
          <Link href={`/admin/policy-builder?id=${id}`} className="text-xs text-accent hover:underline">Edit</Link>
          {onDelete && <button onClick={onDelete} className="text-xs text-danger hover:underline">Delete</button>}
        </div>
      </div>
    </div>
  );
}

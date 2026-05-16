"use client";

import { memo, useCallback } from "react";
import { usePolicyBuilderStore } from "@/store/policy-builder";

function MetadataFormInner() {
  const name = usePolicyBuilderStore((s) => s.name);
  const module = usePolicyBuilderStore((s) => s.module);
  const action = usePolicyBuilderStore((s) => s.action);
  const effect = usePolicyBuilderStore((s) => s.effect);
  const category = usePolicyBuilderStore((s) => s.category);
  const policyId = usePolicyBuilderStore((s) => s.policyId);
  const setMetadata = usePolicyBuilderStore((s) => s.setMetadata);

  const onName = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setMetadata({ name: e.target.value }), [setMetadata]);
  const onModule = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setMetadata({ module: e.target.value }), [setMetadata]);
  const onAction = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setMetadata({ action: e.target.value }), [setMetadata]);
  const onEffect = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => setMetadata({ effect: e.target.value as "ALLOW" | "DENY" }), [setMetadata]);
  const onCategory = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setMetadata({ category: e.target.value }), [setMetadata]);

  return (
    <div className="flex gap-2 mb-3 flex-wrap">
      <input placeholder="Name" value={name} onChange={onName} className="border border-line rounded px-2 py-1 text-sm w-40" />
      <input placeholder="Module" value={module} onChange={onModule} className="border border-line rounded px-2 py-1 text-sm w-28" disabled={!!policyId} />
      <input placeholder="Action" value={action} onChange={onAction} className="border border-line rounded px-2 py-1 text-sm w-28" disabled={!!policyId} />
      <select value={effect} onChange={onEffect} className="border border-line rounded px-2 py-1 text-sm">
        <option value="ALLOW">ALLOW</option>
        <option value="DENY">DENY</option>
      </select>
      <input placeholder="Category" value={category} onChange={onCategory} className="border border-line rounded px-2 py-1 text-sm w-28" />
    </div>
  );
}

export const MetadataForm = memo(MetadataFormInner);

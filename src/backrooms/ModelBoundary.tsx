import { Component, useEffect, useState, type ReactNode } from "react";

// Asset failures stay local to a model, never replacing the game and its HUD.
class ModelErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

const checks = new Map<string, Promise<boolean>>();
// Settled answers are read synchronously, so a model that mounts again never blanks for a frame.
const settled = new Map<string, boolean>();
function availability(url: string) {
  const existing = checks.get(url);
  if (existing) return existing;
  const check = fetch(url, { method: "HEAD" }).then(response => response.ok).catch(() => false).then(value => { settled.set(url, value); return value; });
  checks.set(url, check);
  return check;
}

function AvailableModel({ assetUrl, children, fallback }: { assetUrl: string; children: ReactNode; fallback: ReactNode }) {
  const [available, setAvailable] = useState(() => settled.get(assetUrl) ?? false);
  useEffect(() => {
    let active = true;
    void availability(assetUrl).then(value => { if (active) setAvailable(value); });
    return () => { active = false; };
  }, [assetUrl]);
  return available ? children : fallback;
}

export function ModelBoundary({ children, fallback, assetUrl }: { children: ReactNode; fallback: ReactNode; assetUrl?: string }) {
  return <ModelErrorBoundary key={assetUrl} fallback={fallback}>{assetUrl ? <AvailableModel key={assetUrl} assetUrl={assetUrl} fallback={fallback}>{children}</AvailableModel> : children}</ModelErrorBoundary>;
}
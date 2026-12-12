<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep the imported game rules and simulations in their dedicated game modules so both modes retain their tested behavior.
- Keep room-code multiplayer ephemeral through Lovable Cloud realtime; the source has no account or durable multiplayer data model.
- Keep device-only scores and key preferences local as in the source; do not silently change them to a shared leaderboard.
- Transfer imported binary media through Lovable Assets and never reuse another project’s scoped pointer.

- Resolve Backrooms completion screens through the shared rules helper so vent escapes finish without automatic level advancement in solo and room play.
- Keep rendering adaptation in shared presentation-only modules, with fixed Backrooms light slots and a two-pass viewmodel; this reduces integrated-GPU work without changing simulation or multiplayer timing.
- Dev-only `window.__renderPerformance` exposes measured frame intervals, resolution, calls and triangles for hardware checks; sandbox frame rate is not a Chromebook benchmark.

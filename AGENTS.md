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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## ClassRecall rules
- Recordings stay client-side (localStorage via src/lib/store.ts, video blobs in IndexedDB); Lovable Cloud backs only accounts and Communities. Why: no cloud video sync exists yet.
- Sign-in is passwordless email OTP (signup/login -> verify -> complete-profile); lecturer privilege is profiles.lecturer_status='approved', settable only by admins via trigger. Why: users must not self-grant lecturer rights.
- Student app pages live under the pathless `_student` layout (AppShell sidebar); landing and about use PublicHeader.
- No transcript or summary text is shown until genuine speech-to-text exists; those features appear only as "coming soon". Why: sample text misrepresented recordings.
- Only `local` recordings (made on this device) are editable/deletable; deleteRecording removes the IndexedDB video before metadata. Why: sample lectures are not the user's and a failed delete must not orphan data.
- Recorder lifecycle lives in a focused hook with browser-safe camera constraint helpers; camera replacement is allowed only outside a recording session to keep captured tracks stable.
- Store a review draft under a reserved IndexedDB video-store key and block navigation until capture stops and the draft is durable; this preserves unsaved review footage without altering existing lecture metadata or bookmarks.
- Constrain lecture grids with explicit shrinkable tracks and min-width: 0; only the tab navigation scrolls horizontally, so narrow screens retain access to all content without widening the page.
- Keep device notifications in their own localStorage key and emit them after successful recording actions; notification persistence or audio failures must not change recording outcomes.
- Permission introductions wrap the existing recorder's getUserMedia entry point without replacing its capture lifecycle; only an explicit Allow action requests initial access.
- Communities is a public-to-device informational student route until real authenticated shared services exist; never simulate group membership or messages in localStorage.

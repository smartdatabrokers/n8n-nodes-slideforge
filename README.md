# n8n-nodes-slideforge

This is an n8n community node. It lets you use [SlideForge](https://slideforge.dev) in your n8n workflows.

SlideForge turns structured content into native, editable PowerPoint — real text boxes and shapes, not a picture of a slide. A render takes under a second, your numbers and wording are bound verbatim, and every render comes back with a per-field fidelity report so a workflow can tell whether the slide is trustworthy before it sends it on.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/reference/license/) workflow automation platform.

[Installation](#installation)
[Operations](#operations)
[Credentials](#credentials)
[Compatibility](#compatibility)
[Usage](#usage)
[Resources](#resources)

## Installation

Self-hosted n8n: **Settings → Community nodes → Install**, then enter `n8n-nodes-slideforge`.
See the [n8n community nodes documentation](https://docs.n8n.io/integrations/community-nodes/installation/)
for the details, or our [n8n PowerPoint guide](https://slideforge.dev/guides/n8n-powerpoint) for a
worked sheet-to-deck workflow with screenshots.

## Operations

### Slide

- **Create From Brief** — describe the slide in plain text; SlideForge picks the layout and binds your words.
- **Create From Layout** — bind your own content to a named layout for a deterministic, repeatable render. **Rows** takes a plain array of `{label, value, delta, sub, detail}` — an expression such as `{{ $json.metrics }}` straight from a sheet, a webhook or an Aggregate node — and SlideForge places it where the layout keeps its repeating content (blocks, or the layout's metrics / stages / cards / … slot). Blocks and Data remain for the full schema.
- **Create From Image** — a picture of one slide (PNG, JPEG or WebP, up to 10 MB, from any binary field) comes back as the same slide in an editable .pptx: its text as text boxes, its tables and lists as such. $0.10 per picture; a file that is not a picture costs nothing.

### Deck

- **Create** — render up to 30 slides in parallel and merge them into one file.
- **Create From PDF** — a PDF exported from PowerPoint, Keynote, Google Slides or Canva (up to 50 MB, from any binary field) comes back as an editable deck. The conversion runs in the background and the node returns the queued job at once: follow it with **Job → Get** (which waits up to 60 seconds for the job to finish), then **Job → Download PowerPoint**.
- **Outline** — preview the planned slides and the price before rendering. Free.

### Job

- **Get** — status, fidelity report and warnings for one render.
- **Get Many** — list your recent renders.
- **Download PowerPoint** — attach the .pptx to the item as binary data.
- **Download Preview** — attach the PNG preview to the item as binary data.

### Catalog

- **Get Many Layouts** — every layout, what it is for, and which fields it binds. Free.
- **Get Layout Schema** — the fields, capacity and examples for one layout. Free.

## Credentials

You need a SlideForge API key.

1. Sign up at [slideforge.dev](https://slideforge.dev). New accounts start with **free slides**, no card needed.
2. Go to [**Console → API Keys**](https://slideforge.dev/console/keys) and create a key. It starts
   with `sf_live_`.
3. In n8n, add a **SlideForge API** credential and paste the key.

The credential authenticates with `Authorization: Bearer <key>`.

## Compatibility

Tested against n8n 2.34. Requires Node.js 20 or later.

## Usage

A common shape is three nodes: build the content, render it, then send the file.

1. **SlideForge → Deck → Create** with a `slides` array, for example:

```json
[
  { "brief": "Q3 revenue grew 22% to $4.1M, driven by enterprise renewals" },
  {
    "form": "agenda_list",
    "headline": "What we will cover",
    "blocks": [{ "label": "Results" }, { "label": "Pipeline" }, { "label": "Asks" }]
  }
]
```

2. **SlideForge → Job → Download PowerPoint** with the `job_id` from step 1.
3. **Gmail / Slack / Google Drive** with the binary property `data`.

For one slide from tabular data, skip the JSON: **Google Sheets → Aggregate** (all item data into a
single list) **→ SlideForge → Slide → Create From Layout** with *Layout* `kpi_metrics`, *Headline*
your title and *Rows* `{{ $json.data }}`, where each row is `{label, value, delta}`. The same rows
on `agenda_list` become its blocks; a table layout (`data_table`) asks for *Data* instead.

Check `status` and `fidelity` on the render response before sending the deck onward: a render that is not `complete` is never billed, and its warnings say exactly which field did not fit.

Use **Catalog → Get Many Layouts** once to see the layout names, then **Get Layout Schema** for the exact fields a layout binds.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [SlideForge n8n guide](https://slideforge.dev/guides/n8n-powerpoint) — install, operations, worked workflow
- [SlideForge API documentation](https://slideforge.dev/docs)
- [SlideForge layout catalog](https://slideforge.dev/gallery)

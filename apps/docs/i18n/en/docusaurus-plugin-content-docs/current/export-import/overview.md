---
title: Export & Import
sidebar_position: 1
---

# Export & Import

Everything about reading/writing designs and producing deliverables lives here. JSON is for round-trips; image / PDF / cloud render are for delivery.

## Which doc?

| Need | Doc |
|------|------|
| Save / restore design (JSON) | [Store · Scenes & I/O](../store-api/scenes) |
| Client PNG / JPEG / WebP | [Same · image export](../store-api/scenes) |
| Client PDF | [PDF export](./pdf-export) |
| Large / HD beyond browser limits | [Large format & HD](./hd-exports) |
| Hosted server render (usage-based) | [Cloud Render API](./cloud-render-api) |
| Self-hosted Node headless render | [Server-side image generation](./node-render) |
| Photoshop PSD → editable design (planned) | [PSD Import](./psd-import) |

## Two paths

```text
Editor (browser)
  ├─ store.toJSON() / loadJSON()     → save, sync, templates
  ├─ store.toDataURL() / saveAsPDF() → preview, light delivery
  └─ Cloud / Node                    → large, batch, print-grade
```

The open-source SDK covers client import/export. **Large or batch output** goes through Cloud or self-hosted Node (see Pricing · Cloud & AI).

# 0009 — Visual direction: "Nocturne"

Date: 22 November 2026 · Requested by: Talha (product owner), creative brief of 17 November 2026 · Blueprint:
MTS v2.1 §1 (A-03, A-04), §3; decisions 0004 and 0008
Status: **ADOPTED at the product owner's request** — please confirm or ask for changes; the items under
"Unchanged" are untouched

## Brief

Reimagine the visual design of the storefront and staff dashboard from the ground up, with full creative
freedom, while keeping all functionality, business logic, data and back-end behaviour exactly as they are.

## Decision

The store becomes **one dark room**. Midnight Indigo is the ground of every storefront page, with a fine film
grain; amber is treated as **light rather than paint** (a lamp glow behind a heading, a hairline, a numeral, the
one primary action per screen). Light surfaces become **paper inside the room**: the brand story on the
homepage and the registration card. The approved palette (0008) is kept exactly; four supporting tones are added
as steps of it, not new hues:

| Token | Hex | Role |
| --- | --- | --- |
| Ink | #0A0B16 | Deepest ground: footer, the new-arrivals strip, behind photographs |
| Indigo Veil | #262B4D | Raised edges and hover fills on dark |
| Pale Slate | #C2C4D2 | Long reading text on dark (10.6:1 on Midnight Indigo) |
| Parchment | #EBE7DE | The quiet side of a paper panel |
| Success on dark | #8FC79D | Success text on indigo surfaces (9:1) |

All new pairings are covered by contrast tests in `packages/design-tokens` (4.5:1 text, 3:1 non-text).

## What changed

- **Type.** Playfair Display now ships its italic cut as well (same family, same package). Headlines use a
  fluid display scale above the P-19 scale (`--av-text-mega`, `--av-text-grand`, `--av-text-major`); the second
  line of a two-line headline is set in italic, lit Soft Amber. Prices, forms and tables stay in Inter (0004,
  item 2). Urdu keeps Nastaliq for reading and Naskh for controls; Nastaliq never gets a fake italic.
- **Shell.** A fixed glass header that is clear over the homepage film and turns to smoked glass on scroll; it
  never hides, so the bag and search stay one tap away (including for voice and switch control). The phone menu
  fills the screen with numbered serif lines. The footer ends with the wordmark at the width of the page,
  sinking into the floor.
- **Homepage.** Full-screen film with the headline at display size; three collection "doors" that open on
  hover; a staggered wall of pieces; a dark strip of new arrivals; the brand story on paper with an arched
  photograph and a drop capital. Scroll-linked depth (`--av-drift`) is written through the CSS object model,
  which the style policy allows (0005: still no style attributes).
- **Commerce.** Product cards are lit alcoves; the product page has a tall spotlit stage and a sticky purchase
  column; Shop All has an editorial title band, serif department tabs and drawn filter marks; collections open
  on their cover photograph full-bleed; bag and checkout summaries are raised cards with a doubled hairline.
- **Staff dashboard.** A Warm Ivory desk for long forms and tables with the store's dark room as a sidebar;
  sign-in, enrolment and recovery are a lit card in that room.

## Accessibility and motion

- Focus ring: Warm Ivory on dark, Midnight Indigo on paper; never amber (0004, 0008). The e2e focus test now
  checks a product card on the dark shop (Warm Ivory) and a link on the paper story panel (Midnight Indigo).
- Reveals never fade text: words drift into place at full contrast; only photographs and drawings fade. Every
  animation has a reduced-motion path; the hero film, marquee and depth effects pause with the motion control
  (WCAG 2.2.2).
- Amber is never used for text or focus on light surfaces.

## Unchanged

The approved palette values (0008); functional colours (0004/0008); Playfair Display + Inter; Urdu fonts; the
registration-only Burgundy & Blush palette (0004, item 4); the interim AUREVON wordmark (0004, item 6); the CSP
(0005); 3D release conditions (0007); every route, API call, form field, label, message and test hook.

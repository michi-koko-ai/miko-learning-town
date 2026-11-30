---
name: cape-fit
description: Size a cape from its length in centimetres and fill a fitting card.
---

# Fit a town cape

Use this pattern when a guest asks for a cape size. Ask for the length in whole centimetres if it is missing. Read `references/measure.md` when the guest needs help taking the measurement.

Run `node scripts/check-fit.cjs LENGTH` from this skill’s directory to get a supported size and its inclusive range. When the helper rejects a measurement, explain the supported range and ask for a new measurement. Do not guess a size.

Use the layout in `assets/order-card.md` for the reply. A preview belongs in the conversation. Change a saved fitting order only when the user requests that effect.

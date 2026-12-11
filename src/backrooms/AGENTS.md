# Backrooms rules
- Backrooms interactions re-render props in place, never via revision keys, and ModelBoundary reads settled asset checks synchronously, so an interaction cannot rebuild or blank loaded models.
- Item thumbnails recompute bounds on baked geometry and keep single materials single; presentation angles such as the ammo tilt live in prop-details.ts so world models and artwork agree.
- Dev-only `window.__backroomsView` holds the live `scene` and `gl`, so checks can compare mesh identity and GPU counts across interactions.
- Open drawers never trap: `freeFromDrawers` in rules.ts relocates an overlapped body each step, so drawers opened locally or by a remote player stay solid without sticking anyone.

# Hollywick code map

The browser runs the modules in [dist](dist/) directly. Start with [index.html](dist/index.html) for the canvas stack and [main.js](dist/main.js) for initialization. The game has no application server. The layout worker runs in the browser.

## Trace an edit

1. **Input** starts in [gestures.js](dist/gestures.js). A pointer press chooses a gesture. The editor checks a candidate with [drop.js](dist/drop.js) or drags an existing piece with [handles.js](dist/handles.js).
2. **Preview** runs through [preview.js](dist/preview.js). It keeps one active calculation and the most recent pending position. Releasing or canceling invalidates older replies.
3. **Commit** runs through [edits.js](dist/edits.js). The session keeps authored pieces and lines separate from the derived board. Update the saved state in the edit callback. Regenerate automatic details from it.
4. **Layout** starts at `generate()` in [village.js](dist/village.js). The layout code also runs inside the worker, so keep DOM and WebGL dependencies out of it.
5. **Display** runs through [scene-pieces.js](dist/scene-pieces.js). The renderer reuses unchanged instances. [scene.js](dist/scene.js) advances the moving layer over cached geometry and depth.

## Trace a shake

[globe.js](dist/globe.js) converts device acceleration into a shake. The Weather button calls the same scene command. [weather.js](dist/weather.js) starts the burst. [snow-swirl.js](dist/snow-swirl.js) updates world positions and [render-stage.js](dist/render-stage.js) preserves depth so buildings hide the flakes behind them.

## Style and asset locations

[style.css](dist/style.css) defines the editor and shelf. [panels.css](dist/panels.css) covers dialogs, responsive rules and motion. [ui](dist/ui/) holds the loading styles and decorative SVG files. The card editor uses [editor.css](dist/cards/editor.css) for layout and [interaction.css](dist/cards/interaction.css) for responsive controls and handles. Fonts live in [cards/fonts](dist/cards/fonts/) and [vendor](dist/vendor/).

## Script index

Keep each script below 500 lines. Add a row for each new script and run the repository check in the [README](README.md). Give a module one responsibility and keep its public interface small. Pass callbacks for UI actions that would otherwise require circular imports.

### Start here

| Script | Responsibility |
| --- | --- |
| [dist/boot.js](dist/boot.js) | Show the loading scene, import the editor and handle startup failure. |
| [dist/main.js](dist/main.js) | Restore the working copy, bind editor commands and schedule the first render. |
| [dist/ui/errors.js](dist/ui/errors.js) | Surface uncaught client errors in the page, including missing WebGL support. |
| [dist/ui/loading.js](dist/ui/loading.js) | Own progress steps, busy state, the animated landscape and completion. |
| [dist/controls.js](dist/controls.js) | Create reusable buttons, modal headings, separators, icons and transient messages. |
| [dist/ui/emblems.js](dist/ui/emblems.js) | Supply the artwork for piece categories. |

### Editing and storage

| Script | Responsibility |
| --- | --- |
| [dist/edit-session.js](dist/edit-session.js) | Hold the current village, editor tools and save metadata. Promote edited generated pieces into manual records. |
| [dist/edits.js](dist/edits.js) | Commit changes, queue preview layouts and choose between full and appearance-only redraws. |
| [dist/history.js](dist/history.js) | Restore undo and redo entries. Restore the camera and weather only across village changes. |
| [dist/saves.js](dist/saves.js) | Validate browser data and persist the working copy and named snapshots in local storage. |
| [dist/village-menu.js](dist/village-menu.js) | Run new, save, load, delete, restore and village replacement dialogs. |
| [dist/toolbar.js](dist/toolbar.js) | Bind the edit, history and camera buttons to commands. |
| [dist/shelf.js](dist/shelf.js) | Populate category tabs, the searchable collection and the horizontal shelf. |
| [dist/thumbnail-queue.js](dist/thumbnail-queue.js) | Observe visible tiles and schedule image generation within a frame budget. |
| [dist/preferences.js](dist/preferences.js) | Apply sky, color and weather choices and present device motion permission controls. |
| [dist/street-panel.js](dist/street-panel.js) | Preview paving choices and apply crossing and street lamp settings. |
| [dist/paint-panel.js](dist/paint-panel.js) | Edit a building's colors and lighting, including bulk paint changes. |
| [dist/selection.js](dist/selection.js) | Manage active tools, selection actions, variants and scale controls. |
| [dist/gestures.js](dist/gestures.js) | Translate pointer and keyboard input into camera moves, strokes, taps or completed edits. |
| [dist/drop.js](dist/drop.js) | Construct candidate pieces, check placement and preview the pointer position. |
| [dist/handles.js](dist/handles.js) | Draw the turn ring and project drag and rotation proposals onto the village. |
| [dist/ui/gizmo.js](dist/ui/gizmo.js) | Calculate handle positions and convert drag distances into translation or yaw. |

### Village layout

| Script | Responsibility |
| --- | --- |
| [dist/catalog.js](dist/catalog.js) | Define stable piece IDs, dimensions, plans, variants and category membership. |
| [dist/village.js](dist/village.js) | Expose the layout API and coordinate water, streets, companions and walker generation. |
| [dist/starter.js](dist/starter.js) | Supply the hand-authored example village and empty state. |
| [dist/random-village.js](dist/random-village.js) | Generate a randomized village around a central commons. |
| [dist/snow-base.js](dist/snow-base.js) | Compute world coordinates, spatial lookups, snow margins and limits for pieces and strokes. |
| [dist/footprints.js](dist/footprints.js) | Measure oriented footprints, physical overlap and clearances at ground level. |
| [dist/placement.js](dist/placement.js) | Validate drops, doors, turning space and access to a building. |
| [dist/preview.js](dist/preview.js) | Throttle drag layouts, discard stale replies and run locally if the worker fails. |
| [dist/layout-worker.js](dist/layout-worker.js) | Retain the drag's initial state and return lightweight layouts from a module worker. |
| [dist/route-grid.js](dist/route-grid.js) | Index obstacles, costs and reachable road cells. Search and smooth a route. |
| [dist/street-plan.js](dist/street-plan.js) | Choose frontages, reserve passages and connect main roads, alleys and doorstep walks. |
| [dist/streets.js](dist/streets.js) | Sample curves and circles, find junctions and draw their paving patterns. |
| [dist/fences.js](dist/fences.js) | Convert painted strokes into fitted fence panels and account for shorter spans. |
| [dist/streams.js](dist/streams.js) | Snap stream endpoints and assemble connected chains and tributaries. |
| [dist/mill-race.js](dist/mill-race.js) | Test paddle clearance and trace the channel through the watermill. |
| [dist/passages.js](dist/passages.js) | Align routes through arches and decks and locate stream intersections. |
| [dist/crossings.js](dist/crossings.js) | Place bridges at road crossings and derive unobstructed walking and skating routes. |
| [dist/neighborhood.js](dist/neighborhood.js) | Place generated ponds, decorations, street lamps and residents around the layout. |

### Rendering

| Script | Responsibility |
| --- | --- |
| [dist/scene.js](dist/scene.js) | Expose the scene API, apply appearance changes and schedule animation frames. |
| [dist/render-stage.js](dist/render-stage.js) | Own the renderer, lights, scene graphs, clock synchronization and cached color and depth passes. |
| [dist/scene-pieces.js](dist/scene-pieces.js) | Reconcile a layout with existing meshes, lights, walkers and shadows, then release removed instances. |
| [dist/camera.js](dist/camera.js) | Frame the disc, animate zoom, project screen coordinates and resize the sky. |
| [dist/scene-selection.js](dist/scene-selection.js) | Pick pieces and strokes and render selection markers, fences and placement previews. |
| [dist/terrain.js](dist/terrain.js) | Build and resize the base and paint snow, roads, water, shadows and doorstep stones. |
| [dist/thumbnails.js](dist/thumbnails.js) | Render a piece in an isolated studio and cache its shelf image. |
| [dist/atmosphere.js](dist/atmosphere.js) | Define lighting presets, normalize appearance choices and draw the sky. |
| [dist/aurora.js](dist/aurora.js) | Draw the moving northern lights on the sky layer. |
| [dist/reflections.js](dist/reflections.js) | Animate instanced river glints around bridge decks. |
| [dist/weather.js](dist/weather.js) | Mix ambient snow and chimney smoke with the 3D shake effect. |
| [dist/globe.js](dist/globe.js) | Handle motion permission and reject drift and isolated sensor bumps. |
| [dist/snow-swirl.js](dist/snow-swirl.js) | Simulate the airborne point cloud, deflect flakes around walls and settle them onto the disc. |

### Models and animation

| Script | Responsibility |
| --- | --- |
| [dist/models.js](dist/models.js) | Assemble model instances with the shape builders, attach rigged figures and manage thumbnail lifetime. |
| [dist/casting.js](dist/casting.js) | Batch geometry, share casting resources and update paint, glows and clock hands. |
| [dist/house.js](dist/house.js) | Build the main structure, roof and facade for a building plan. |
| [dist/house-parts.js](dist/house-parts.js) | Build reusable windows, doors, signs, gables, clocks and spires. |
| [dist/shop-details.js](dist/shop-details.js) | Add trade-specific roof details, motifs and window displays. |
| [dist/winter-lane.js](dist/winter-lane.js) | Construct the additional building fittings and the north gatehouse. |
| [dist/scenery.js](dist/scenery.js) | Build non-building pieces including trees, furnishings, bridges and figure groups. |
| [dist/decor.js](dist/decor.js) | Define additional ornaments, their bases, light metadata and geometry. |
| [dist/snowdrift.js](dist/snowdrift.js) | Generate the snowdrift mesh for each variation. |
| [dist/colors.js](dist/colors.js) | Resolve color schemes, paint overrides, pigment substitutions and paving colors. |
| [dist/porcelain.js](dist/porcelain.js) | Shade glazed ceramic and window glass and update the window tint. |
| [dist/interiors.js](dist/interiors.js) | Drive per-piece flame rhythms, window halos and reflected light on snow. |
| [dist/residents.js](dist/residents.js) | Match building plans to resident roles, clothing and props. |
| [dist/costumes.js](dist/costumes.js) | Build role-specific headwear, accessories and clothing. |
| [dist/figures.js](dist/figures.js) | Apply sampled joint poses and move figures over paths, bridges and ice. |
| [dist/footways.js](dist/footways.js) | Build the pedestrian graph and find itineraries between destinations. |
| [dist/outings.js](dist/outings.js) | Schedule trips, visits, pauses and social interactions. |
| [dist/motion.js](dist/motion.js) | Supply precomputed walk and idle joint samples. |
| [dist/visits-motion.js](dist/visits-motion.js) | Supply baked walking, running and gesture samples for visits. |

### Photos and cards

| Script | Responsibility |
| --- | --- |
| [dist/photo-actions.js](dist/photo-actions.js) | Clear transient previews and launch photo capture or the lazy-loaded card editor. |
| [dist/ui/photo.js](dist/ui/photo.js) | Present the snapshot and its save and card actions. |
| [dist/capture.js](dist/capture.js) | Capture a photo or freeze a separate camera and weather state for card rendering. |
| [dist/cards/editor.js](dist/cards/editor.js) | Manage the card editing session, gallery, photo inputs, preview and export commands. |
| [dist/cards/wording.js](dist/cards/wording.js) | Bind greeting, message and signature inputs to text, font, size and color settings. |
| [dist/cards/designs.js](dist/cards/designs.js) | Define the portrait and landscape templates, their editable fields and image slots. |
| [dist/cards/fonts.js](dist/cards/fonts.js) | List and load the local card fonts. |
| [dist/cards/art.js](dist/cards/art.js) | Composite backgrounds, trimmed photo frames and lettering onto a canvas. |
| [dist/cards/stationery.js](dist/cards/stationery.js) | Paint portrait borders, illustrations and page treatments. |
| [dist/cards/landscape.js](dist/cards/landscape.js) | Arrange decorative artwork on landscape designs. |
| [dist/cards/landscape-motifs.js](dist/cards/landscape-motifs.js) | Draw reusable landscape illustrations including trains, flowers and lanterns. |
| [dist/cards/motifs.js](dist/cards/motifs.js) | Provide shared drawing primitives, colors and holiday motifs. |
| [dist/cards/handles.js](dist/cards/handles.js) | Interpret selection, drag, pinch, rotation and resize gestures on the proof. |
| [dist/cards/layout.js](dist/cards/layout.js) | Constrain transformed frames and text boxes to the card. |
| [dist/cards/png.js](dist/cards/png.js) | Write 300 dpi density metadata and download the finished PNG. |

### Optional audio

| Script | Responsibility |
| --- | --- |
| [dist/audio/config.js](dist/audio/config.js) | Enable each installed audio channel and supply credits for the settings panel. |
| [dist/audio/clips.js](dist/audio/clips.js) | Map effect names to start offsets and durations in seconds. |
| [dist/audio/layers.js](dist/audio/layers.js) | Choose the clips, volumes, delays and rates for each piece. |
| [dist/audio/sound.js](dist/audio/sound.js) | Unlock Web Audio on input, load buffers, mix channels and persist volume settings. |
| [dist/audio/panel.js](dist/audio/panel.js) | Present volume controls for installed channels and explain silent builds. |

### Third-party runtime

| Script | Responsibility |
| --- | --- |
| [dist/vendor/three.core.min.js](dist/vendor/three.core.min.js) | Three.js math, cameras, meshes, geometry and core data types. |
| [dist/vendor/three.module.min.js](dist/vendor/three.module.min.js) | Three.js WebGL renderer, shader support and browser exports. |
| [dist/vendor/round.js](dist/vendor/round.js) | Three.js rounded box geometry for softened porcelain edges. |
| [dist/vendor/icons.js](dist/vendor/icons.js) | Lucide SVG paths used by editor buttons. |

### Maintenance

| Script | Responsibility |
| --- | --- |
| [scripts/check-repo.mjs](scripts/check-repo.mjs) | Audit script length, code map links, audio exclusions and static module dependencies. |
| [scripts/benchmark-layout.mjs](scripts/benchmark-layout.mjs) | Compare full and preview CPU layout times for the sample and a larger village. |
| [scripts/retarget.mjs](scripts/retarget.mjs) | Bake local walk and idle FBX clips into the figure rig's joint channels with Three.js. |
| [scripts/retarget-visits.py](scripts/retarget-visits.py) | Use Blender to bake the additional movement and interaction clips. |

### Tests

| Script | Responsibility |
| --- | --- |
| [tests/appearance.mjs](tests/appearance.mjs) | Verify palette changes and recoloring across meshes and scene presets. |
| [tests/audio.mjs](tests/audio.mjs) | Check silent startup, clip coverage, mixing and storage with mocked audio. |
| [tests/aurora.mjs](tests/aurora.mjs) | Exercise the sky animation and drawing behavior. |
| [tests/card-gestures.mjs](tests/card-gestures.mjs) | Exercise photo manipulation, pointer gestures and frame handles. |
| [tests/card-layout.mjs](tests/card-layout.mjs) | Check transformed bounds and resizing on both card orientations. |
| [tests/cards.mjs](tests/cards.mjs) | Check templates, fonts, composition and print density. |
| [tests/clocks.mjs](tests/clocks.mjs) | Check local clock time on cloned and nested tower faces. |
| [tests/decor.mjs](tests/decor.mjs) | Check ornament geometry, scale and placement. |
| [tests/fences.mjs](tests/fences.mjs) | Test fence painting, continuity, fitting and collisions. |
| [tests/gizmo.mjs](tests/gizmo.mjs) | Verify drag and rotation math and handle positions. |
| [tests/globe.mjs](tests/globe.mjs) | Test rim changes, motion permission, shake detection, snow depth and settling. |
| [tests/interiors.mjs](tests/interiors.mjs) | Check indoor lighting modes, flicker and window illumination. |
| [tests/loading.mjs](tests/loading.mjs) | Test loading progress, busy state and cleanup. |
| [tests/outdoor-lights.mjs](tests/outdoor-lights.mjs) | Check independent fixture lighting and ground glow. |
| [tests/outings.mjs](tests/outings.mjs) | Verify destinations, route traversal and villager interactions. |
| [tests/painting.mjs](tests/painting.mjs) | Drive the editor with simulated pointer gestures and verify changes and undo. |
| [tests/passages.mjs](tests/passages.mjs) | Test road and water routing at bridges and gatehouses. |
| [tests/performance.mjs](tests/performance.mjs) | Check spatial lookup accuracy, worker scheduling, resource disposal and audio retry bounds. |
| [tests/random-village.mjs](tests/random-village.mjs) | Validate randomized layouts, the commons and road geometry. |
| [tests/rerouting.mjs](tests/rerouting.mjs) | Verify that edited buildings reconnect to appropriate streets. |
| [tests/residents.mjs](tests/residents.mjs) | Check resident assignments, models and generated population. |
| [tests/rim.mjs](tests/rim.mjs) | Verify edge placement, orientation, scale and protected obstacles. |
| [tests/saves.mjs](tests/saves.mjs) | Check saved data validation, naming, recovery and storage behavior. |
| [tests/streams.mjs](tests/streams.mjs) | Test snapping, joins and preservation of manual waterways. |
| [tests/variations.mjs](tests/variations.mjs) | Exercise tree and snow shapes, scaling and stable choices. |
| [tests/village.mjs](tests/village.mjs) | Cover model geometry, generated layouts, growth, collisions and dense street networks. |

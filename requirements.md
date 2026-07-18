# PicPack Requirements

## Product Goal

PicPack is a local, portable image compression app for Windows and Linux. It should support bulk image preparation with previews before applying changes.

## Platform And Runtime

- Build a local desktop app, preferably distributed as a portable executable.
- Support Windows and Linux from day one.
- Use Crystal for the native application shell.
- Use TypeScript for the frontend.
- Use `naqvis/webview` for the desktop webview GUI.
- Use `crystal-vips` for native image processing.
- Use esbuild for frontend bundling.
- Use Mithril for the frontend UI.
- Use pnpm for frontend package management.
- Use as few dependencies as practical.
- Prefer TypeScript or JavaScript dependencies first when they are sufficient, native dependencies second when speed or capability requires them, and shelling out only if the other options are unavailable or too slow.
- Use `Ragmaanir/microtest` for Crystal tests.
- Use `Ragmaanir/microtest.ts` for TypeScript tests.

## Supported Formats

- Input formats: BMP, JPEG, PNG, WebP, TIFF.
- Output formats: BMP, JPEG, PNG, WebP.
- If lossy WebP support is not sufficient through simpler libraries, use `crystal-vips`.

## File Loading

- Users should be able to drag images into the app.
- Users should be able to drag folders into the app.
- Folder loading should probably be recursive by default.
- Recursion should be configurable.

## Bulk Workflow

- The app should be centered around bulk operations.
- Users load a set of images, configure compression and naming strategies, preview results, and only then apply the operation.
- The workflow should feel similar to batch rename tools such as KRename or pyRenamer.
- There should be one main preview shown at a time because image previews need visual space.
- The loaded image list should still support batch-wide and per-image settings.
- Different compression strategies should be applicable to different loaded images.
- Different naming strategies should be applicable to different loaded images.

## Compression And Processing

- Prioritize high quality output and native speed.
- Compression settings should include at least JPEG quality.
- Resizing and downscaling should be supported.
- Cropping should be supported.
- Filters should be supported, including sharpening.
- A sequential processing pipeline should be possible.
- The tentative pipeline order is:
  1. Crop
  2. Filter
  3. Threshold
  4. Downscale
  5. Sharpen
  6. Compress, for example via JPEG
- The image processing layer should ideally be composable enough to support a filter or pipeline engine.

## Presets And Configuration

- Provide GUI presets first.
- Maintain an internal JSON representation for processing strategies.
- A user-facing JSON command-chain format may be useful later, but the exact requirements are not decided yet.
- Avoid locking in the final architecture too early.

## Preview Requirements

- Users should be able to preview compression output before applying changes.
- The preview should show the compressed image.
- The preview should show output size.
- The preview should show size reduction.
- For the current proof of concept:
  - Drag one image into the app.
  - Show the original image on the left half of the window.
  - Show a quality slider at the top.
  - Show the compressed preview on the right half of the window.
  - When the quality slider changes, show loading dots over the preview.
  - Hide the loading dots after compression finishes.
  - Do not save files yet.
  - Do not treat the proof of concept as an architecture decision.

## Naming And Output Strategies

- The app should support group naming strategies.
- The app should support individual output names.
- Example: one image may use a suffix strategy while another may be explicitly named `special_img.jpg`.
- Supported output strategies should include:
  - Create a copy with a suffix next to the original.
  - Put all output files into a chosen folder.
  - Other safe copy/export strategies as needed.
- Replacing originals should not exist as an option because it is too unsafe.

## Settings Scope

- There should be a global default compression strategy.
- Per-image settings should be supported.
- A global checkbox or equivalent should allow applying a setting globally.
- Individual images should still be able to override global defaults where needed.

## Open Questions

- Exact GUI shape for assigning different compression and naming strategies to subsets of loaded images.
- Exact JSON schema for internal strategy representation.
- Exact preset list.
- Exact native packaging and portable distribution shape for Windows and Linux.
- Exact handling of very large batches, preview caching, cancellation, and background processing.

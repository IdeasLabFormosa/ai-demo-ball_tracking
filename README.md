# Trajectory · Ball Tracking

A buildless, pure frontend explorer for the saved results in `data/`. It uses the Playground 2 layout: result history on the left, video and trajectory layers in the center, one small ROI crop, and a video navigator on the right. The desktop workspace fits the viewport; only history and video lists scroll internally. On narrow screens, the ROI sits beneath the video within the same bounded workspace.

## Run

Double-click `Start.command` in Finder, or run it with Bash:

```sh
bash Start.command
```

The launcher uses http://localhost:8123. Keep its Terminal window open and press **Ctrl+C** to stop. To use a different port, run `bash Start.command --port=8124`. It works regardless of your current working directory.

Alternatively, start the server directly:

```sh
node scripts/serve.mjs
```

Open http://localhost:8000. If that port is occupied, use `node scripts/serve.mjs --port=8123` and open http://localhost:8123. Node 22, FFmpeg, and ffprobe are required for source video preparation. No npm installation, inference service, or runtime API is needed. The local server supports byte-range requests for video seeking.

Every launch automatically checks the source videos and results, creates or repairs optimized MP4s and thumbnails, updates the manifest and size report, removes obsolete generated copies, and rebuilds `dist/` before serving. Unchanged videos are reused using SHA-256 source and output checksums stored in the ignored `.cache/` folder. Replacing a video under the same filename is detected automatically. The first launch on a machine prepares every source once.

While the server runs, it watches `data/videos/` and `data/results/`. Adding, replacing, or deleting a video, changing a tag, or adding/removing results automatically runs preparation and rebuilding again. The local browser refreshes both navigators after a successful update, preserving the selected history, video, and frame when available. Removed selections fall back to an available item. Published pages check for a newly deployed catalog every 15 seconds and on returning to the tab. Result and heatmap content changes update the catalog revision, and replaced video files use versioned URLs. Watcher errors are printed in the terminal; fix the data and edit it again to retry. Generated files do not retrigger the watcher. On a clean clone without `data/videos/`, committed playback videos can be previewed and saved results/tags refreshed without FFmpeg; an existing but empty source folder deliberately produces an empty catalog.

## Explore

Choose a result history and video. Newly added history folders appear first; their discovery order is saved in the generated manifest so editing tags/results does not reorder the list. The hamburger button slides the history panel closed and expands the workspace; Escape also closes it. On narrow screens the panel starts closed, and opening it temporarily hides the video rail to preserve space, matching the template. Filter the video list by the labels in that history’s `tag.json`. When running the local Node server, right-click the main video to edit its label. Shift+G marks the current video Good, Shift+B marks it Problematic, and Shift+U sets it to Unlabeled. Changes are saved to the selected history’s `tag.json` and automatically rebuilt. GitHub Pages displays the published labels read-only.

Toggle raw output, fitting curve, and extrapolation with the right-side legend buttons. Click the ROI card to select it and show its actual ROI bounds and one small detection ring on the main video; click again to deselect. There is no ROI legend entry. Each color swatch opens the template-style palette and hex picker. SVG plots use fixed screen-sized dots, current-frame contours, translucent paths, series-wide hover highlighting, coordinate tooltips, click selection, and double-click seeking. Paths reveal through the current frame, matching the template. The ROI card has a larger default desktop size, `clamp(200px, (viewport height − 32px) / 3, 280px)`. Double-click to toggle 1.8× enlargement; enlargement selects the card and highlights its border. Its image and SVG marker share the same viewport transform. Both windows show only the detected location, using a small amber hollow circle with a fixed 4 px screen radius, 2 px stroke, and hover highlighting. The ROI dimensions and coordinate rows are omitted. The eye-icon Heatmap button at the right of the header toggles the overlay without changing ROI selection, zoom, or pan. A slashed eye indicates that the heatmap is hidden. The ROI viewer extends the surrounding video background with its aspect ratio preserved, with the actual ROI outlined by a green bounding box. Content outside the actual ROI is retained. The default view fits the actual ROI to 90% of the drawable area below the header and centers it there. Surrounding video content fills the viewport wherever source pixels are available; the heatmap stays within its saved model-input bounds. Geometry stays in original image coordinates even though the playback copies are smaller. Frames without saved ROI geometry show an empty card. No inference button or invalid-tail layer is included.

The playback bar floats inside the video and appears on hover, interaction, or keyboard focus. It uses the template’s play/stop icons and an impact tag positioned on the timeline. No metadata or helper text is displayed below it.

Space plays or stops; left/right or comma/period step frames; Home/End jump to the ends; Shift+left jumps to the nearest earlier impact or frame zero; Shift+right jumps to the last frame; I jumps to impact; Shift+up/down changes videos. The timeline also seeks directly. Playback shortcuts are captured before focused buttons, legend toggles, or sliders can activate, and held Space does not repeatedly toggle playback. Typing fields and open dialogs retain their normal editing keys. Browser/system shortcuts with Ctrl, Command, or Alt are preserved.

Both windows support wheel/pinch zoom, drag panning, and plus/minus/zero keys when focused. Zoom stays within 1–32×. Pan bounds are recalculated from the fitted image, viewport, and zoom to prevent dragging past the image edges. Double-clicking the main video background resets its view. Main-video image, plots, selected ROI geometry, and fixed-size markers stay aligned at all zoom levels.

Frame requests are queued with one active seek and the latest pending request. Image, plots, and ROI publish together after the decoder presents the matching frame. Rapid scrubbing/held arrow keys coalesce pending work. Playback uses video presentation timestamps; switching videos cancels older loads and seeks. Playback stops when the page loses focus or becomes hidden.

## Data and video preparation

All displayed footage, thumbnails, labels, and trajectories originate in `data/`. The UI reads the generated `data/manifest.json`, `data/web/` playback copies and thumbnails, and `data/results/<history>/results/<video>/output.json`. The selected video’s heatmap archive is loaded once and decoded in the browser using native ZIP/zlib decompression. The provided moving-detector maps are 32 × 32 uint8 arrays. Heatmaps use the template’s JET palette, a 0.05 threshold, and alpha 178/255 (70% opacity for clearer contrast). Frames without a saved map show their crop without a heatmap. The background uses the full video frame at playback resolution. The heatmap covers only its original model-input window, clipped at video edges, and stays aligned with the detection; the extended background has no heatmap. Content outside the actual ROI is not masked or cropped. Completed heatmaps publish only if they still match the presented frame.

Original videos in `data/videos/` are retained locally and ignored by Git. Commit `data/web/`, `data/manifest.json`, and `data/results/` with the application. This keeps the original 109 MiB clip out of Git and avoids shipping the roughly 390 MiB original collection.

Normally, just add/remove clips in `data/videos/` and run `node scripts/serve.mjs`. Match result folders to the source filename without its extension: `data/results/<history>/results/<video-stem>/output.json`. Different sources must have distinct stems. Videos without a result still appear and play, with a message explaining the missing trajectory. Missing `tag.json` files default to unlabeled. Deleted source videos disappear from the catalog and deployment; original result archives are preserved locally.

For preparation without starting the server:

```sh
node scripts/prepare.mjs --build
```

Changes are detected automatically. To explicitly re-encode every source with the current settings:

```sh
node scripts/prepare.mjs --rebuild
```

Videos are H.264/yuv420p MP4, capped at 960 pixels on the longest edge, without audio, with `faststart` metadata. All decodable source frames are retained in order. Timestamps are normalized to the source average frame rate to match the saved frame-indexed results; high-frame-rate videos are not reduced to 30 fps. Some original containers have inaccurate nominal frame counts, so the catalog uses counted decoded frames. Frame stepping in browsers uses timestamp seeking rather than a scientific decoder.

Only the selected video is loaded; other list items use small lazy-loaded JPEG thumbnails. History changes reuse the current video. Videos use metadata preload and the server supports range requests.

## GitHub Pages

The workflow in `.github/workflows/pages.yml` deploys pushes to `main` or `master`, and can be run manually. In the repository’s **Settings → Pages → Build and deployment**, select **GitHub Actions**. Commit and push this project to trigger deployment.

```sh
node scripts/build.mjs
```

Startup also builds this directory automatically. The build contains only the static UI, manifest, and currently referenced result files, thumbnails, and optimized videos; it excludes orphaned results and removed videos. All asset URLs are relative, so a GitHub Pages repository subpath works. The build does not require FFmpeg or original videos once the generated assets are committed.

After the terminal reports “Data ready” and “Static site ready”, the tracked generated files are ready for your usual Git commit and push. Nothing is committed or pushed automatically. If a refresh fails, fix the error before committing.

See `VIDEO_REPORT.md` for automatically updated media sizes. Run `node --test tests/*.test.mjs` to check incremental preparation, replacements, deletion cleanup, asset repair, empty libraries, and deployment filtering (requires FFmpeg and ffprobe).

The video navigator shows thumbnails, filenames, display-oriented source resolutions, and tags with the original text alignment, without a search field or duration/frame-count/file-size details. Hover a card for an animated 3× thumbnail preview styled to match the original navigator, constrained to the viewport; leaving, scrolling, resizing, or selecting a video dismisses it. The label filter remains available.

Preparation honors phone display-rotation metadata, matching the template decoder. Rotation is baked into playback pixels and thumbnails once; manifest dimensions use the displayed orientation so trajectories and ROI coordinates stay aligned. Existing unrotated derivatives are reused during the orientation-fix upgrade.

Saved extrapolation can extend beyond the source video. The timeline includes every saved extrapolation point after the fitted/detected sequence, holds the final video image after the footage ends, and shows “Extrapolation (video ended)”. Playback continues at the source frame rate; scrubbing, frame keys, End, and double-clicking trajectory points can reach the extended frames. ROI/heatmaps appear only when saved data exists for that logical frame.

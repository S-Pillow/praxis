# SPINE: a sidebar that folds without moving its icons

An app sidebar that folds to a slim rail. The edge slides over the words, which blur out, while every icon stays on exactly the same spot. Section titles shrink to hairlines, counts become dots, and pages inside a group stay as beads on a thread, so you can still see and reach them. On a phone the same rows become a bar along the bottom that swipes sideways, and a group opens as a sheet.

It is shown in a made-up app for a glasshouse. The big page title widens into the room that the sidebar gives back.

**Run:** open `index.html` directly, or run `python catalog/examples/start.py spine` from the repository root. The page takes its font from `../shared-type/`; the sidebar itself needs no other folder.

**Reuse:** copy `sidebar.css`, `sidebar.js` and the two license files. There is no React, no Tailwind and no library.

```html
<aside class="sb" id="sidebar">
  <nav class="sb-scroll" aria-label="Main">
    <h2 class="sb-title"><span>Workspace</span></h2>
    <ul>
      <li><a class="sb-row" href="#inbox">
        <span class="sb-icon" aria-hidden="true"><svg viewBox="0 0 24 24">…</svg><i class="sb-dot"></i></span>
        <span class="sb-text"><span class="sb-words"><span class="sb-label">Inbox</span></span></span></a></li>
    </ul>
  </nav>
</aside>
```

```js
const nav = FoldingSidebar.create(document.getElementById('sidebar'), {
  foldBelow: 1000,                       // folds by itself in windows narrower than this
  onGo: page => showPage(page),          // a row was chosen; the page is the part after #
  onFold: folded => remember(folded)     // the person folded it; save it if you like
});
nav.mark('inbox');                       // choose a page from your own code
nav.count('inbox', 3, 'unread');         // a number when open, a dot on the rail; 0 clears it
nav.fold(true);
```

Copy the group and the fold button from `index.html`. Colors and sizes are the tokens at the top of `sidebar.css`. Any 24 by 24 line icon works: add `data-move` with `draw`, `hop`, `swing`, `grow` or `turn` to the part that should play (for `draw`, also `pathLength="1"`).

**When to choose it:** an app with about five to fifteen places that people move between all day. A site with four pages only needs links across the top.

**Limits:** one level of pages inside a group. Rows are links with a `#page` address; for full addresses, change the small `id` function in `sidebar.js`. The choice to fold is not remembered unless you save it in `onFold`. The app and its numbers are invented. Checked in Chromium and Firefox with software rendering, including phone-sized windows, not on a physical phone or in Safari.

**Access:** rows are real links and buttons, and still work without JavaScript. Up, Down, Home and End move between rows, Right and Left open and close a group, and Escape closes a sheet or a name label. Folded rows keep their names for screen readers and show them on hover and on keyboard focus. With reduced motion every change is immediate.

**Source:** adapted from [Sidebar nav](https://motion-brew.com/components/sidebar-nav) in Motion Brew by Md Eftakher (MIT), which S-Pillow found as [Sidebar nav by Lukas van Uden on PeerUI](https://peerui.dev/@lukasvanuden/sidebar-nav). Rewritten for this folder in plain HTML, CSS and JavaScript. What changed: icons and group pages no longer shift when it folds, the fold button stays put, rows are links, and the demo app, drawing and icon movements are new. Keep [LICENSE-MOTION-BREW.txt](LICENSE-MOTION-BREW.txt) with the sidebar and [LICENSE-LUCIDE.txt](LICENSE-LUCIDE.txt) with the icons, which are from Lucide 1.98.0. The rest is original Praxis code, Apache-2.0.

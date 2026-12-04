# TaskRing ORBIT 04 brand

The canonical orbit emblem is defined in `scripts/generate-orbit-icons.mjs`. `pnpm icons:generate` produces the SVG favicon, 32px PNG fallback, 192/512px installation icons, 180px Apple touch icon, and a separately padded 512px Android maskable icon. The generator uses only Node built-ins. `pnpm dev` and `pnpm build` generate assets automatically. The old pwa-* assets are retained for previous clients; the new manifest uses versioned URLs to avoid stale icon caches. App name, scope, start URL and identity remain unchanged. Installed OS icons may require browser manifest refresh or reinstalling the PWA shortcut; no site-data deletion is needed.

V5: deep-space nebula, starfield and orbital emblem; installed Android launcher icons may require a WebAPK/shortcut refresh. Manifest scope and start URL are unchanged.

V6: unchanged V5 emblem and colors, circular transparent SVG/16/32 favicon, antialiased rounded transparent 192/512 icons, full-bleed Apple/maskable variants for operating-system clipping. Scope, manifest URL and app identity remain unchanged.

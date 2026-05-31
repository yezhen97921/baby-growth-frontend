/* ============================================================
   theme.js  —  single white preset + tweak → CSS variable compiler
   净白 · 商店:亮白留白 + 绿色主体 + 橙色高亮
   Plain script. Exposes window.THEME = { PRESETS, build, VIBES }.
   ============================================================ */
(function () {
  // ---- tiny color utils (hex only) ----
  function clamp(n) { return Math.max(0, Math.min(255, Math.round(n))); }
  function hx(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function toHex(r, g, b) { return '#' + [r, g, b].map(v => clamp(v).toString(16).padStart(2, '0')).join(''); }
  function mix(a, b, t) { const A = hx(a), B = hx(b); return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
  function lum(h) { const c = hx(h); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }
  function inkOn(h) { return lum(h) > 0.62 ? '#1d1d1f' : '#ffffff'; }

  // ---- the single preset: clean white, green primary, orange highlight ----
  const PRESETS = {
    d: {
      name: '净白 · 商店',
      blurb: '亮白留白 · 绿色主体 + 橙色高亮,克制清爽',
      swatch: '#2f9e60',
      primary: '#2f9e60', accent: '#f1812e',
      radius: 16, density: 1.14, layout: 'flow',
      fontDisplay: '-apple-system, BlinkMacSystemFont, "SF Pro SC", "Noto Sans SC", system-ui, sans-serif',
      light: { bg: '#ffffff', surface: '#ffffff', surface2: '#f4f6f4', ink: '#1d1f1d', inkSoft: '#6b716b', inkFaint: '#8a8f8a', line: '#ebeeec', lineStrong: '#d4dad5' },
      dark: { bg: '#000000', surface: '#161a17', surface2: '#1f251f', ink: '#f2f5f2', inkSoft: '#a9b0a9', inkFaint: '#828a82', line: '#222822', lineStrong: '#313a31' },
      paper: 'none',
      shadow: { sm: '0 1px 3px rgba(0,0,0,.04)', md: '0 2px 8px rgba(0,0,0,.05), 0 8px 24px rgba(0,0,0,.05)', lg: '0 4px 16px rgba(0,0,0,.07), 0 20px 48px rgba(0,0,0,.10)' },
    },
  };

  const VIBES = ['d'].map(id => ({ id, ...PRESETS[id] }));

  // ---- compile a token map from preset + tweaks ----
  function build(opts) {
    const presetId = opts.preset || 'd';
    const P = PRESETS[presetId] || PRESETS.d;
    const dark = !!opts.dark;
    const base = dark ? P.dark : P.light;

    const primary = opts.primary || P.primary;
    const accent = opts.accent || P.accent;

    // derive soft companions against the surface
    const primarySoft = dark ? mix(primary, base.surface2, 0.62) : mix(primary, base.bg, 0.82);
    const accentSoft = dark ? mix(accent, base.surface2, 0.62) : mix(accent, base.bg, 0.8);

    const radius = Math.round((P.radius) * (opts.radiusScale != null ? opts.radiusScale : 1));
    const density = (opts.density != null ? opts.density : P.density);

    const vars = {
      '--bg': base.bg,
      '--surface': base.surface,
      '--surface-2': base.surface2,
      '--ink': base.ink,
      '--ink-soft': base.inkSoft,
      '--ink-faint': base.inkFaint,
      '--line': base.line,
      '--line-strong': base.lineStrong,
      '--primary': primary,
      '--primary-soft': primarySoft,
      '--primary-ink': inkOn(primary),
      '--accent': accent,
      '--accent-soft': accentSoft,
      '--radius': radius + 'px',
      '--radius-sm': Math.round(radius * 0.66) + 'px',
      '--radius-lg': Math.round(radius * 1.45) + 'px',
      '--space': String(density),
      '--shadow-sm': P.shadow.sm,
      '--shadow': P.shadow.md,
      '--shadow-lg': P.shadow.lg,
      '--font-display': P.fontDisplay,
      '--paper': dark ? 'none' : P.paper,
    };
    return { vars, layout: opts.layout || P.layout, presetId, dark };
  }

  function apply(el, opts) {
    const { vars } = build(opts);
    for (const k in vars) el.style.setProperty(k, vars[k]);
    el.setAttribute('data-preset', opts.preset || 'd');
    el.setAttribute('data-dark', (!!opts.dark).toString());
  }

  window.THEME = { PRESETS, VIBES, build, apply, mix };
})();

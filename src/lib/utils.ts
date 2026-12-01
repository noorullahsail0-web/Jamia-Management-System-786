import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export async function compressImage(file: File, maxWidth = 400, maxHeight = 400, quality = 0.5): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

export function sanitizeHtml2Canvas(clonedDoc: Document) {
  try {
    const PALETTES: Record<string, Record<number, string>> = {
      emerald: {
        50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0', 300: '#6ee7b7',
        400: '#34d399', 500: '#10b981', 600: '#059669', 700: '#047857',
        800: '#065f46', 900: '#064e3b', 950: '#022c22',
      },
      green: {
        50: '#f0fdf4', 100: '#dcfce7', 200: '#bbf7d0', 300: '#86efac',
        400: '#4ade80', 500: '#22c55e', 600: '#16a34a', 700: '#15803d',
        800: '#166534', 900: '#14532d', 950: '#052e16',
      },
      teal: {
        50: '#f0fdfa', 100: '#ccfbf1', 200: '#99f6e4', 300: '#5eead4',
        400: '#2dd4bf', 500: '#14b8a6', 600: '#0d9488', 700: '#0f766e',
        800: '#115e59', 900: '#134e4a', 950: '#042f2e',
      },
      gray: {
        50: '#f9fafb', 100: '#f3f4f6', 200: '#e5e7eb', 300: '#d1d5db',
        400: '#9ca3af', 500: '#6b7280', 600: '#4b5563', 700: '#374151',
        800: '#1f2937', 900: '#111827', 950: '#030712',
      },
      neutral: {
        50: '#fafafa', 100: '#f5f5f5', 200: '#e5e5e5', 300: '#d4d4d4',
        400: '#a3a3a3', 500: '#737373', 600: '#525252', 700: '#404040',
        800: '#262626', 900: '#171717', 950: '#0a0a0a',
      },
      slate: {
        50: '#f8fafc', 100: '#f1f5f9', 200: '#e2e8f0', 300: '#cbd5e1',
        400: '#94a3b8', 500: '#64748b', 600: '#475569', 700: '#334155',
        800: '#1e293b', 900: '#0f172a', 950: '#020617',
      },
      zinc: {
        50: '#fafafa', 100: '#f4f4f5', 200: '#e4e4e7', 300: '#d4d4d8',
        400: '#a1a1aa', 500: '#71717a', 600: '#52525b', 700: '#3f3f46',
        800: '#27272a', 900: '#18181b', 950: '#09090b',
      },
      amber: {
        50: '#fffbeb', 100: '#fef3c7', 200: '#fde68a', 300: '#fcd34d',
        400: '#fbbf24', 500: '#f59e0b', 600: '#d97706', 700: '#b45309',
        800: '#92400e', 900: '#78350f', 950: '#451a03',
      },
      yellow: {
        50: '#fefce8', 100: '#fef9c3', 200: '#fef08a', 300: '#fde047',
        400: '#facc15', 500: '#eab308', 600: '#ca8a04', 700: '#a16207',
        800: '#854d0e', 900: '#713f12', 950: '#422006',
      },
      orange: {
        50: '#fff7ed', 100: '#ffedd5', 200: '#fed7aa', 300: '#fdba74',
        400: '#fb923c', 500: '#f97316', 600: '#ea580c', 700: '#c2410c',
        800: '#9a3412', 900: '#7c2d12', 950: '#431407',
      },
      red: {
        50: '#fef2f2', 100: '#fee2e2', 200: '#fecaca', 300: '#fca5a5',
        400: '#f87171', 500: '#ef4444', 600: '#dc2626', 700: '#b91c1c',
        800: '#991b1b', 900: '#7f1d1d', 950: '#450a0a',
      },
      sky: {
        50: '#f0f9ff', 100: '#e0f2fe', 200: '#bae6fd', 300: '#7dd3fc',
        400: '#38bdf8', 500: '#0ea5e9', 600: '#0284c7', 700: '#0369a1',
        800: '#075985', 900: '#0c4a6e', 950: '#082f49',
      },
      blue: {
        50: '#eff6ff', 100: '#dbeafe', 200: '#bfdbfe', 300: '#93c5fd',
        400: '#60a5fa', 500: '#3b82f6', 600: '#2563eb', 700: '#1d4ed8',
        800: '#1e40af', 900: '#1e3a8a', 950: '#172554',
      },
      indigo: {
        50: '#eef2ff', 100: '#e0e7ff', 200: '#c7d2fe', 300: '#a5b4fc',
        400: '#818cf8', 500: '#6366f1', 600: '#4f46e5', 700: '#4338ca',
        800: '#3730a3', 900: '#312e81', 950: '#1e1b4b',
      },
    };

    const UNSUPPORTED_FN_TRIGGER = /(?:oklch|oklab|lch|hwb|light-dark|color-mix|relative-color)\s*\(|(?:^|[\s:,/(])color\s*\(/i;
    const UNSUPPORTED_FN_NAMES = new Set([
      'oklch',
      'oklab',
      'lch',
      'hwb',
      'light-dark',
      'color-mix',
      'relative-color',
      'color',
    ]);

    // Canvas-based exact CSS color -> rgb()/rgba() converter
    const colorCache = new Map<string, string>();
    const tmpCanvas = document.createElement('canvas');
    tmpCanvas.width = 1;
    tmpCanvas.height = 1;
    const tmpCtx = tmpCanvas.getContext('2d', { willReadFrequently: true });

    const toSafeRgb = (cssColor: string, fallback = 'rgba(0, 0, 0, 0)'): string => {
      const key = cssColor.trim();
      const cached = colorCache.get(key);
      if (cached !== undefined) return cached;

      let result = fallback;
      if (tmpCtx && key && !key.includes('var(')) {
        try {
          tmpCtx.clearRect(0, 0, 1, 1);
          tmpCtx.fillStyle = '#010203';
          tmpCtx.fillStyle = key;
          const normalized = tmpCtx.fillStyle;
          if (normalized !== '#010203') {
            if (typeof normalized === 'string' && (normalized.startsWith('#') || normalized.startsWith('rgb'))) {
              result = normalized;
            } else {
              tmpCtx.fillRect(0, 0, 1, 1);
              const [r, g, b, a] = tmpCtx.getImageData(0, 0, 1, 1).data;
              if (a === 0) {
                result = 'rgba(0, 0, 0, 0)';
              } else if (a === 255) {
                result = `rgb(${r}, ${g}, ${b})`;
              } else {
                result = `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
              }
            }
          }
        } catch {
          result = fallback;
        }
      }

      colorCache.set(key, result);
      return result;
    };

    const hexToRgba = (hex: string, alpha: number): string => {
      const clean = hex.replace('#', '');
      if (clean.length === 6) {
        const r = parseInt(clean.slice(0, 2), 16);
        const g = parseInt(clean.slice(2, 4), 16);
        const b = parseInt(clean.slice(4, 6), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
      }
      return `rgba(0, 0, 0, ${alpha})`;
    };

    const resolveVarColorFallback = (varName: string): string => {
      const lower = varName.toLowerCase();
      if (lower.includes('white')) return '#ffffff';
      if (lower.includes('black')) return '#000000';
      let palette = PALETTES.emerald;
      for (const name of Object.keys(PALETTES)) {
        if (lower.includes(`-${name}-`) || lower.endsWith(`-${name}`)) {
          palette = PALETTES[name];
          break;
        }
      }
      const shadeMatch = lower.match(/-(50|100|200|300|400|500|600|700|800|900|950)\b/);
      if (shadeMatch) {
        const shade = Number(shadeMatch[1]);
        if (palette[shade]) return palette[shade];
      }
      return palette[600];
    };

    // Balanced-parenthesis replacement for nested calls like color-mix(in oklab, oklch(...) 50%, transparent)
    const scrubUnsupportedCalls = (
      input: string,
      resolver: (fnName: string, fullCall: string) => string
    ): string => {
      if (!input || !UNSUPPORTED_FN_TRIGGER.test(input)) return input;

      let out = '';
      let i = 0;
      const lowerInput = input.toLowerCase();

      while (i < input.length) {
        let matchedName: string | null = null;
        let openParenIdx = -1;

        for (const fnName of UNSUPPORTED_FN_NAMES) {
          if (lowerInput.startsWith(fnName, i)) {
            const prevChar = i === 0 ? '' : input[i - 1];
            if (prevChar && /[a-zA-Z0-9_-]/.test(prevChar)) {
              continue;
            }
            let j = i + fnName.length;
            while (j < input.length && /\s/.test(input[j])) j++;
            if (input[j] === '(') {
              matchedName = fnName;
              openParenIdx = j;
              break;
            }
          }
        }

        if (matchedName && openParenIdx !== -1) {
          let depth = 0;
          let k = openParenIdx;
          while (k < input.length) {
            if (input[k] === '(') depth++;
            else if (input[k] === ')') {
              depth--;
              if (depth === 0) break;
            }
            k++;
          }

          if (depth === 0) {
            const fullCall = input.slice(i, k + 1);
            out += resolver(matchedName, fullCall);
            i = k + 1;
            continue;
          }
        }

        out += input[i];
        i++;
      }

      return out;
    };

    const resolvedVars = new Map<string, string>();

    const processCssText = (cssText: string): string => {
      if (!cssText || !UNSUPPORTED_FN_TRIGGER.test(cssText)) return cssText;

      // 1. Replace color-mix(in ..., var(--color-...) X%, transparent) with true rgba()
      let newCss = cssText.replace(
        /color-mix\s*\(\s*in\s+[\w-]+\s*,\s*var\(\s*(--[\w-]+)\s*\)\s+(\d+(?:\.\d+)?)%\s*,\s*transparent\s*\)/gi,
        (_m, varName: string, pct: string) => {
          const alpha = Math.max(0, Math.min(1, parseFloat(pct) / 100));
          const baseColor = resolvedVars.get(varName) || resolveVarColorFallback(varName);
          if (baseColor.startsWith('#')) return hexToRgba(baseColor, alpha);
          const rgbMatch = baseColor.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
          if (rgbMatch) return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${alpha})`;
          return `rgba(0, 0, 0, ${alpha})`;
        }
      );

      // 2. Replace color-mix(in ..., currentcolor X%, transparent)
      newCss = newCss.replace(
        /color-mix\s*\(\s*in\s+[\w-]+\s*,\s*currentcolor\s+(\d+(?:\.\d+)?)%\s*,\s*transparent\s*\)/gi,
        (_m, pct: string) => {
          const alpha = Math.max(0, Math.min(1, parseFloat(pct) / 100));
          return `rgba(0, 0, 0, ${alpha})`;
        }
      );

      // 3. Replace all remaining unsupported color functions (respecting balanced parens)
      newCss = scrubUnsupportedCalls(newCss, (fnName, fullCall) => {
        if (fnName === 'color-mix' && fullCall.includes('transparent')) {
          return 'rgba(0, 0, 0, 0.15)';
        }
        return toSafeRgb(fullCall, 'rgba(0, 0, 0, 0)');
      });

      // 4. Record resolved --color-* variables for subsequent passes
      const varDeclRegex = /(--[\w-]+)\s*:\s*([^;}]+?)\s*(?:;|(?=\}))/g;
      let varMatch: RegExpExecArray | null;
      while ((varMatch = varDeclRegex.exec(newCss)) !== null) {
        const [, varName, val] = varMatch;
        if (val && !val.includes('var(')) {
          resolvedVars.set(varName, val.trim());
        }
      }

      return newCss;
    };

    // 1. Inline same-origin <link rel="stylesheet"> tags and remove links to avoid CORS & re-parsing oklch
    const linkTags = Array.from(clonedDoc.getElementsByTagName('link'));
    linkTags.forEach((link) => {
      try {
        if (link.rel === 'stylesheet' || link.as === 'style') {
          const href = link.getAttribute('href') || '';
          const isAbsolute = href.includes('://') || href.startsWith('//');
          const isSameOrigin = !isAbsolute || href.startsWith(window.location.origin);

          if (isSameOrigin && href) {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', href, false);
            xhr.send(null);
            if (xhr.status === 200 && xhr.responseText) {
              const inlineStyle = clonedDoc.createElement('style');
              inlineStyle.textContent = processCssText(xhr.responseText);
              clonedDoc.head.appendChild(inlineStyle);
            }
          }
          link.remove();
        }
      } catch {
        try {
          link.remove();
        } catch {
          // ignore
        }
      }
    });

    // 2. Sanitize every <style> tag anywhere in clonedDoc
    const styleTags = Array.from(clonedDoc.getElementsByTagName('style'));
    styleTags.forEach((tag) => {
      try {
        const cssText = tag.textContent || tag.innerHTML;
        if (cssText && UNSUPPORTED_FN_TRIGGER.test(cssText)) {
          tag.textContent = processCssText(cssText);
        }
      } catch (styleErr) {
        console.warn('Failsafe: error sanitizing a style tag:', styleErr);
      }
    });

    // 3. Append safe fallback CSS variables for Tailwind v4 shadow/ring/palette defaults
    try {
      const fallbackStyle = clonedDoc.createElement('style');
      const varLines: string[] = [];
      for (const [name, shades] of Object.entries(PALETTES)) {
        for (const [shade, hex] of Object.entries(shades)) {
          varLines.push(`--color-${name}-${shade}: ${hex} !important;`);
        }
      }
      fallbackStyle.textContent = `
        *, ::before, ::after {
          ${varLines.join('\n          ')}
          --color-white: #ffffff !important;
          --color-black: #000000 !important;
          --tw-ring-color: transparent !important;
          --tw-ring-shadow: none !important;
          --tw-shadow: none !important;
          --tw-shadow-colored: none !important;
          --tw-ring-offset-shadow: none !important;
          --tw-outline-style: none !important;
          --tw-ring-offset-width: 0 !important;
          --tw-ring-offset-color: transparent !important;
          --tw-shadow-color: transparent !important;
          --tw-inset-shadow-color: transparent !important;
          --tw-ring-inset-shadow-color: transparent !important;
          --color-primary: ${PALETTES.emerald[900]} !important;
          --color-primary-light: ${PALETTES.emerald[500]} !important;
        }
        html, body {
          background-color: #ffffff !important;
          color: #000000 !important;
        }
      `;
      clonedDoc.head.appendChild(fallbackStyle);
    } catch (fallbackErr) {
      console.warn('Failsafe: error appending fallback styles:', fallbackErr);
    }

    // 4. Cross-realm computed style scrubbing on EVERY element (HTML and SVG!)
    // IMPORTANT: Never use `el instanceof HTMLElement` because clonedDoc lives in a separate iframe realm
    // and SVGElement is not an HTMLElement.
    const view = clonedDoc.defaultView || window;
    const colorProps: Array<[keyof CSSStyleDeclaration, string]> = [
      ['color', 'color'],
      ['backgroundColor', 'background-color'],
      ['borderTopColor', 'border-top-color'],
      ['borderRightColor', 'border-right-color'],
      ['borderBottomColor', 'border-bottom-color'],
      ['borderLeftColor', 'border-left-color'],
      ['outlineColor', 'outline-color'],
      ['textDecorationColor', 'text-decoration-color'],
      ['webkitTextStrokeColor', '-webkit-text-stroke-color'],
      ['fill', 'fill'],
      ['stroke', 'stroke'],
      ['stopColor', 'stop-color'],
      ['floodColor', 'flood-color'],
      ['lightingColor', 'lighting-color'],
      ['boxShadow', 'box-shadow'],
      ['textShadow', 'text-shadow'],
      ['backgroundImage', 'background-image'],
    ];

    const allElements = [
      clonedDoc.documentElement,
      clonedDoc.body,
      ...Array.from(clonedDoc.querySelectorAll('*')),
    ].filter(Boolean);

    allElements.forEach((el) => {
      try {
        if (!el || !('style' in el)) return;
        const styledEl = el as HTMLElement;

        // Clean inline style attribute if needed
        const inlineStyle = styledEl.getAttribute?.('style');
        if (inlineStyle && UNSUPPORTED_FN_TRIGGER.test(inlineStyle)) {
          styledEl.setAttribute('style', processCssText(inlineStyle));
        }

        // Clean computed styles so html2canvas CSSParsedDeclaration never encounters oklch/oklab/color-mix/color()
        const cs = view.getComputedStyle(styledEl);
        for (const [camelProp, kebabProp] of colorProps) {
          const val = cs[camelProp];
          if (typeof val === 'string' && val && UNSUPPORTED_FN_TRIGGER.test(val)) {
            const safeVal = scrubUnsupportedCalls(val, (_fnName, fullCall) =>
              toSafeRgb(fullCall, kebabProp === 'color' ? '#000000' : 'rgba(0, 0, 0, 0)')
            );
            styledEl.style.setProperty(kebabProp, safeVal, 'important');
          }
        }

        const tag = styledEl.tagName?.toUpperCase();
        if (tag === 'IMG') {
          styledEl.style.display = 'block';
          (styledEl as HTMLImageElement).referrerPolicy = 'no-referrer';
        } else if (tag === 'TABLE') {
          styledEl.style.borderCollapse = 'collapse';
        }
      } catch {
        // ignore element-level errors
      }
    });
  } catch (globalErr) {
    console.warn('Failsafe: global error in sanitizeHtml2Canvas:', globalErr);
  }
}

import { scopeSvg } from '../guideline-system/svgScope';
import type {
  LogoAnalysis,
  LogoAsset,
  LogoClassification,
  LogoComplexity,
  LogoOrientation,
  SvgViewBox,
} from '../types/guideline';

const ignoredColors = new Set(['none', 'transparent', 'currentcolor', 'inherit']);
const graphicsSelector = 'path,rect,circle,ellipse,line,polyline,polygon,text,use,image';
const definitionSelector = 'defs,clipPath,mask,pattern,marker,symbol';
const artworkElements = (svg: Element) => Array.from(svg.querySelectorAll(graphicsSelector)).filter(node => !node.closest(definitionSelector));

function parseLength(value: string | null): number | null {
  if (!value) return null;
  const match = value.trim().match(/^([+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(px|pt|pc|mm|cm|in|q)?$/i);
  if (!match) return null;
  const factors: Record<string, number> = { px: 1, pt: 96/72, pc: 16, mm: 96/25.4, cm: 96/2.54, in: 96, q: 96/101.6 };
  const parsed = Number(match[1]) * (factors[(match[2] || 'px').toLowerCase()] ?? 1);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function normalizeColor(value: string): string | null {
  const color = value.trim().toLowerCase();
  if (ignoredColors.has(color) || color.startsWith('url(') || color.startsWith('var(')) return null;

  const short = color.match(/^#([0-9a-f]{3})(?:[0-9a-f])?$/i);
  if (short) {
    const [r, g, b] = short[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }

  const hex = color.match(/^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/i);
  if (hex) return `#${hex[1]}`.toUpperCase();

  const rgb = color.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)/i);
  if (rgb) {
    const parts = rgb.slice(1, 4).map((part) => Math.max(0, Math.min(255, Math.round(Number(part)))));
    return `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
  }

  // Resolve named colors, percentages and HSL through the browser's CSS color parser.
  // Canvas reads the normalized CSS color without inserting untrusted markup.
  if (typeof document !== 'undefined') {
    const ctx = document.createElement('canvas').getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#010203';
      ctx.fillStyle = color;
      const first = ctx.fillStyle;
      ctx.fillStyle = '#040506';
      ctx.fillStyle = color;
      const second = ctx.fillStyle;
      if (first === second) {
        const resolved = first.match(/^#([0-9a-f]{6})$/i);
        if (resolved) return '#' + resolved[1].toUpperCase();
        const rgba = first.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)/i);
        if (rgba) return '#' + rgba.slice(1,4).map(n=>Math.round(Number(n)).toString(16).padStart(2,'0')).join('').toUpperCase();
      }
    }
  }
  return null;
}

function resolveViewBox(svg: SVGSVGElement): SvgViewBox {
  const rawViewBox = svg.getAttribute('viewBox');
  if (rawViewBox) {
    const values = rawViewBox.trim().split(/[\s,]+/).map(Number);
    if (values.length === 4 && values.every(Number.isFinite) && values[2] > 0 && values[3] > 0) {
      return { x: values[0], y: values[1], width: values[2], height: values[3] };
    }
  }

  const width = parseLength(svg.getAttribute('width'));
  const height = parseLength(svg.getAttribute('height'));
  if (width === null || height === null) throw new Error('SVG의 크기 정보를 확인할 수 없습니다. Illustrator에서 아트보드 크기와 viewBox를 포함해 SVG로 다시 저장해 주세요.');
  return { x: 0, y: 0, width, height };
}

function sanitizeStyleText(value: string): string {
  return value
    .replace(/@import[^;]+;?/gi, '')
    .replace(/url\(\s*([^)]*)\)/gi, (all,raw:string) => /^#[^\s"'()]+$/.test(raw.trim().replace(/^(['"])(.*)\1$/, '$2')) ? all : 'none')
    .replace(/javascript\s*:/gi, '');
}

function sanitize(svg: SVGSVGElement): void {
  svg.querySelectorAll('script, foreignObject, iframe, object, embed, animate, animateMotion, animateTransform, set').forEach((node) => node.remove());

  svg.querySelectorAll('style').forEach((node) => {
    node.textContent = sanitizeStyleText(node.textContent ?? '');
  });

  const nodes = [svg, ...Array.from(svg.querySelectorAll('*'))];
  nodes.forEach((node) => {
    [...node.attributes].forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim().toLowerCase();
      if (name.startsWith('on')) node.removeAttribute(attribute.name);
      if ((name === 'href' || name.endsWith(':href')) && !value.startsWith('#') && !(node.localName === 'image' && /^data:image\/(?:png|jpeg|gif|webp);base64,/i.test(value))) {
        node.removeAttribute(attribute.name);
      }
      if (name === 'style' || /url\(/i.test(attribute.value)) {
        node.setAttribute(attribute.name, sanitizeStyleText(attribute.value));
      }
    });
  });
}

function addColor(colors: Set<string>, raw: string | null | undefined): void {
  if (!raw) return;
  const normalized = normalizeColor(raw);
  if (normalized) colors.add(normalized);
}

function detectColors(svg: SVGSVGElement): string[] {
  const colors = new Set<string>();
  const nodes = [svg, ...Array.from(svg.querySelectorAll('*'))];

  nodes.forEach((node) => {
    addColor(colors, node.getAttribute('fill'));
    addColor(colors, node.getAttribute('stroke'));

    if(node.localName==='stop') addColor(colors,node.getAttribute('stop-color'));
    const style = node.getAttribute('style') ?? '';
    for (const match of style.matchAll(/(?:fill|stroke|stop-color)\s*:\s*([^;]+)/gi)) {
      addColor(colors, match[1]);
    }
  });

  svg.querySelectorAll('style').forEach((styleNode) => {
    const css = styleNode.textContent ?? '';
    for (const match of css.matchAll(/(?:fill|stroke|stop-color)\s*:\s*([^;}]+)/gi)) {
      addColor(colors, match[1]);
    }
  });

  return [...colors];
}

function detectColorUsage(svg: SVGSVGElement): LogoAnalysis['color'] {
  const occurrences = new Map<string, number>();
  const count = (raw: string | null | undefined) => {
    if (!raw) return;
    const normalized = normalizeColor(raw);
    if (!normalized) return;
    occurrences.set(normalized, (occurrences.get(normalized) ?? 0) + 1);
  };

  const nodes = [svg, ...Array.from(svg.querySelectorAll('*'))];
  nodes.forEach((node) => {
    count(node.getAttribute('fill'));
    count(node.getAttribute('stroke'));
    if(node.localName==='stop') count(node.getAttribute('stop-color'));
    const style = node.getAttribute('style') ?? '';
    for (const match of style.matchAll(/(?:fill|stroke|stop-color)\s*:\s*([^;]+)/gi)) count(match[1]);
  });

  svg.querySelectorAll('style').forEach((styleNode) => {
    const css = styleNode.textContent ?? '';
    for (const match of css.matchAll(/(?:fill|stroke|stop-color)\s*:\s*([^;}]+)/gi)) count(match[1]);
  });

  const total = [...occurrences.values()].reduce((sum, value) => sum + value, 0);
  const colors = [...occurrences.entries()]
    .map(([hex, value]) => ({
      hex,
      occurrences: value,
      usageRatio: total ? value / total : 0,
    }))
    .sort((a, b) => b.occurrences - a.occurrences);

  return {
    colors,
    dominant: colors[0]?.hex ?? null,
    colorCount: colors.length,
  };
}

function classifyOrientation(ratio: number): LogoOrientation {
  if (ratio >= 2.2) return 'horizontal';
  if (ratio <= 0.72) return 'vertical';
  if (ratio >= 0.85 && ratio <= 1.2) return 'compact';
  return 'balanced';
}

function transformPoint(x: number, y: number, matrix: DOMMatrix): { x: number; y: number } {
  return {
    x: matrix.a * x + matrix.c * y + matrix.e,
    y: matrix.b * x + matrix.d * y + matrix.f,
  };
}

function measureVisualGeometry(
  serializedSvg: string,
  viewBox: SvgViewBox,
): { bounds: SvgViewBox; smallDetailRatio: number } {
  if (typeof document === 'undefined' || !document.body) {
    return { bounds: viewBox, smallDetailRatio: 0 };
  }

  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-100000px;top:-100000px;width:1000px;height:1000px;opacity:0;pointer-events:none;';
  host.innerHTML = scopeSvg(serializedSvg,'bramer-analysis');
  document.body.appendChild(host);

  try {
    const mounted = host.querySelector('svg');
    if (!mounted) return { bounds: viewBox, smallDetailRatio: 0 };

    const graphics = Array.from(
      mounted.querySelectorAll<SVGGraphicsElement>(graphicsSelector),
    ).filter((element) => {
      if (element.closest(definitionSelector)) return false;
      const style = getComputedStyle(element);
      if (style.visibility === 'hidden' || style.visibility === 'collapse') return false;
      for (let node: Element | null = element; node && node !== host; node = node.parentElement) {
        const computed = getComputedStyle(node);
        if (computed.display === 'none' || Number(computed.opacity) === 0) return false;
      }
      return true;
    });
    // getCTM includes the root SVG viewBox-to-viewport scaling. Convert every
    // measured point back into root viewBox coordinates before using it for
    // aspect ratio, clear-space and canvas occupancy recommendations.
    const rootCTM = mounted.getCTM();
    const rootInverse = rootCTM ? rootCTM.inverse() : null;

    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    const areas: number[] = [];

    graphics.forEach((element) => {
      try {
        const box = element.getBBox();
        const style = getComputedStyle(element);
        // Browser getBBox() commonly excludes stroke extents. Approximate those
        // extents in local coordinates before applying the element transform.
        const stroke = style.stroke !== 'none' && Number(style.strokeOpacity) !== 0
          ? Math.max(0, parseFloat(style.strokeWidth) || 0) / 2 : 0;
        const local = {x:box.x-stroke,y:box.y-stroke,width:box.width+2*stroke,height:box.height+2*stroke};
        if (local.width <= 0 || local.height <= 0) return;
        const elementCTM = element.getCTM();
        if (!elementCTM) return;
        const matrix = rootInverse ? rootInverse.multiply(elementCTM) : elementCTM;

        const points = [
          transformPoint(local.x, local.y, matrix),
          transformPoint(local.x + local.width, local.y, matrix),
          transformPoint(local.x, local.y + local.height, matrix),
          transformPoint(local.x + local.width, local.y + local.height, matrix),
        ];

        const xs = points.map((point) => point.x);
        const ys = points.map((point) => point.y);
        const elementMinX = Math.min(...xs);
        const elementMaxX = Math.max(...xs);
        const elementMinY = Math.min(...ys);
        const elementMaxY = Math.max(...ys);

        minX = Math.min(minX, elementMinX);
        maxX = Math.max(maxX, elementMaxX);
        minY = Math.min(minY, elementMinY);
        maxY = Math.max(maxY, elementMaxY);
        areas.push(Math.max(0, (elementMaxX - elementMinX) * (elementMaxY - elementMinY)));
      } catch {
        // Some SVG elements cannot expose a bounding box in every browser.
      }
    });

    if (![minX, minY, maxX, maxY].every(Number.isFinite) || maxX <= minX || maxY <= minY) {
      return { bounds: viewBox, smallDetailRatio: 0 };
    }

    const bounds = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
    const visualArea = Math.max(Number.MIN_VALUE, bounds.width * bounds.height);
    const smallDetails = areas.filter((area) => area / visualArea < 0.0125).length;

    return {
      bounds,
      smallDetailRatio: areas.length ? smallDetails / areas.length : 0,
    };
  } catch {
    return { bounds: viewBox, smallDetailRatio: 0 };
  } finally {
    host.remove();
  }
}

function classifyLogo(
  svg: SVGSVGElement,
  visualRatio: number,
  pathCount: number,
  groupCount: number,
): { type: LogoClassification; confidence: number } {
  const textCount = svg.querySelectorAll('text').length;

  if (textCount > 0 && pathCount > 0) return { type: 'combination', confidence: 0.8 };
  if (textCount > 0) return { type: 'wordmark', confidence: 0.9 };
  if (visualRatio >= 2.2) return { type: 'wordmark', confidence: pathCount >= 2 ? 0.74 : 0.62 };
  if (visualRatio >= 0.82 && visualRatio <= 1.22 && pathCount <= 8) return { type: 'symbol', confidence: 0.7 };
  if (visualRatio >= 0.82 && visualRatio <= 1.22 && pathCount > 18 && groupCount >= 2) return { type: 'emblem', confidence: 0.64 };
  return { type: 'unknown', confidence: 0.46 };
}

function complexityLabel(score: number): LogoComplexity {
  if (score <= 25) return 'low';
  if (score <= 55) return 'medium';
  if (score <= 75) return 'high';
  return 'very-high';
}

function roundToStep(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function analyzeSvg(svg: SVGSVGElement, serializedSvg: string, viewBox: SvgViewBox): LogoAnalysis {
  const visual = measureVisualGeometry(serializedSvg, viewBox);
  const visualAspectRatio = visual.bounds.height > 0 ? visual.bounds.width / visual.bounds.height : viewBox.width / viewBox.height;
  const orientation = classifyOrientation(visualAspectRatio);

  const artwork = artworkElements(svg);
  const paths = artwork.filter(node=>node.localName==='path');
  const pathCount = paths.length;
  const groupCount = Array.from(svg.querySelectorAll('g')).filter(node=>!node.closest(definitionSelector)).length;
  const elementCount = artwork.length;
  const commandCount = paths.reduce((sum, path) => {
    const commands = path.getAttribute('d')?.match(/[a-df-z]/gi)?.length ?? 0;
    return sum + commands;
  }, 0);

  const color = detectColorUsage(svg);
  const rawScore =
    pathCount * 2.2 +
    elementCount * 1.2 +
    commandCount * 0.18 +
    color.colorCount * 4 +
    visual.smallDetailRatio * 30;
  const complexityScore = Math.max(0, Math.min(100, Math.round(rawScore)));
  const complexity = complexityLabel(complexityScore);
  const classification = classifyLogo(svg, visualAspectRatio, pathCount, groupCount);

  let clearSpace = 0.25;
  const rationale: string[] = ['Base clear space 0.25X'];

  if (complexity === 'high') {
    clearSpace += 0.05;
    rationale.push('High structural complexity +0.05X');
  } else if (complexity === 'very-high') {
    clearSpace += 0.1;
    rationale.push('Very high structural complexity +0.10X');
  }
  if (orientation === 'compact') {
    clearSpace += 0.05;
    rationale.push('Compact proportion +0.05X');
  }
  if (visual.smallDetailRatio >= 0.25) {
    clearSpace += 0.05;
    rationale.push('Fine detail density +0.05X');
  }
  clearSpace = Math.max(0.2, Math.min(0.5, roundToStep(clearSpace, 0.05)));

  let minimumDigitalPx = 32;
  if (complexity === 'medium') minimumDigitalPx += 8;
  if (complexity === 'high') minimumDigitalPx += 16;
  if (complexity === 'very-high') minimumDigitalPx += 24;
  if (visual.smallDetailRatio >= 0.2) minimumDigitalPx += 8;
  if (visualAspectRatio >= 4) minimumDigitalPx += 8;
  minimumDigitalPx = Math.max(24, Math.min(96, roundToStep(minimumDigitalPx, 4)));

  const minimumPrintMm = Math.max(6, Math.min(24, Math.round(minimumDigitalPx / 4)));

  const canvasArea = Math.max(Number.MIN_VALUE, viewBox.width * viewBox.height);
  const visualArea = Math.max(0, visual.bounds.width * visual.bounds.height);
  const canvasOccupancy = Math.max(0, Math.min(1, visualArea / canvasArea));

  return {
    geometry: {
      width: viewBox.width,
      height: viewBox.height,
      aspectRatio: viewBox.width / viewBox.height,
      visualAspectRatio,
      orientation,
      visualBounds: visual.bounds,
      canvasOccupancy,
    },
    structure: {
      elementCount,
      pathCount,
      groupCount,
      commandCount,
      smallDetailRatio: visual.smallDetailRatio,
      complexityScore,
      complexity,
    },
    color,
    classification,
    recommendation: {
      xBasis: 'logo-height',
      clearSpace,
      minimumPrintMm,
      minimumDigitalPx,
      rationale,
    },
  };
}

export function parseLogoSvg(raw: string, fileName = 'logo.svg'): LogoAsset {
  if (!raw.trim()) throw new Error('빈 SVG 파일입니다. 로고 파일을 다시 선택해 주세요.');
  if (raw.length > 10 * 1024 * 1024) throw new Error('SVG 파일이 너무 큽니다. 10MB 이하로 최적화해 주세요.');
  const parser = new DOMParser();
  const document = parser.parseFromString(raw, 'image/svg+xml');
  if (document.querySelector('parsererror')) throw new Error('SVG 코드를 읽을 수 없습니다. 올바른 SVG 파일인지 확인해주세요.');

  const root = document.documentElement;
  if (root.tagName.toLowerCase() !== 'svg') throw new Error('SVG 루트 요소가 없습니다.');

  const svg = root as unknown as SVGSVGElement;
  sanitize(svg);
  const viewBox = resolveViewBox(svg);
  if (!Number.isFinite(viewBox.width / viewBox.height) || !Number.isFinite(viewBox.width * viewBox.height) || viewBox.width / viewBox.height <= 0) throw new Error('SVG의 가로세로 비율이 올바르지 않습니다.');
  svg.setAttribute('viewBox', [viewBox.x, viewBox.y, viewBox.width, viewBox.height].join(' '));
  if (!svg.querySelector('path,rect,circle,ellipse,line,polyline,polygon,text,use,image')) throw new Error('SVG에 표시할 로고 요소가 없습니다.');
  const serializer = new XMLSerializer();
  // Preserve root presentation attributes when the artwork is nested into a
  // guideline SVG. Geometry attributes belong to the generated viewport instead.
  const wrapper = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  if(svg.id) wrapper.setAttribute('id',svg.id);
  const inherited = /^(?:fill|stroke|color|opacity|style|class|font(?:-.+)?|text-anchor|letter-spacing|word-spacing|visibility|paint-order|clip-path|mask|filter|transform|shape-rendering|text-rendering)(?:-.+)?$/i;
  for (const attribute of Array.from(svg.attributes)) {
    if (inherited.test(attribute.name)) wrapper.setAttribute(attribute.name,attribute.value);
  }
  for (const child of Array.from(svg.childNodes)) wrapper.appendChild(child.cloneNode(true));
  const inner = serializer.serializeToString(wrapper);
  const serializedSvg = serializer.serializeToString(svg);
  const colors = detectColors(svg);
  const analysis = analyzeSvg(svg, serializedSvg, viewBox);

  return {
    fileName,
    raw: serializedSvg,
    inner,
    viewBox,
    aspectRatio: viewBox.width / viewBox.height,
    colors,
    analysis,
  };
}

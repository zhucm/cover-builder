import { zipSync } from 'fflate';
import logoUrl from '../logo.png';

export { logoUrl as defaultLogoUrl };
export const WIDTH = 1175;
export const HEIGHT = 500;
const TITLE_LINE_LIMIT = 7;
const TITLE_WRAP_WIDTH = TITLE_LINE_LIMIT * 72;
export const templates = [
  ['左图右文', '浅色', 'left'], ['左图右文', '深色', 'left'],
  ['上图下文', '浅色', 'top'], ['上图下文', '深色', 'top'],
  ['左文右图', '浅色', 'right'], ['左文右图', '深色', 'right'],
  ['照片封面', '标准标题', 'photo'], ['照片封面', '等大标题', 'photo'],
];
export const fonts = {
  黑体: '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif',
  宋体: '"Songti SC", SimSun, "Noto Serif CJK SC", serif',
  楷体: '"Kaiti SC", KaiTi, serif',
  圆体: 'Yuanti SC, "PingFang SC", sans-serif',
};

const rulerSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200">
<g fill="none" stroke="#FFFFFF" stroke-linecap="round" stroke-linejoin="round">
<path stroke-width="12" d="M22 18h40v164H22zM87 18l130 164H87z"/>
<path stroke-width="7" d="M23 48h14m-14 24h9m-9 24h14m-14 24h9m-9 24h14M113 98l44 56h-44z"/>
</g></svg>`;

export const rulerAsset = {
  id: 'ruler',
  name: '直尺.svg',
  svg: rulerSvg,
  colors: { '#ffffff': null },
  transform: {},
  layouts: {},
};

const imageCache = new Map();
const svgCache = new Map();
const SVG_CACHE_LIMIT = 64;

export function loadImage(url) {
  const cache = url.startsWith('data:image/svg+xml;') ? svgCache : imageCache;
  const cached = cache.get(url);
  if (cached) {
    if (cache === svgCache) {
      cache.delete(url);
      cache.set(url, cached);
    }
    return cached;
  }
  const image = new Image();
  const ready = new Promise((resolve, reject) => {
    image.onload = () => resolve(image);
    image.onerror = () => {
      if (cache.get(url) === ready) cache.delete(url);
      reject(new Error('无法读取这张图片'));
    };
  });
  cache.set(url, ready);
  if (cache === svgCache && cache.size > SVG_CACHE_LIMIT) cache.delete(cache.keys().next().value);
  image.src = url;
  return ready;
}

export function svgUrl(svg, colors) {
  let result = svg;
  if (colors) {
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    mapSvgColors(doc, key => colors[key] ?? key);
    result = new XMLSerializer().serializeToString(doc);
  }
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(result);
}

const colorPattern = /#[0-9a-f]{8}\b|#[0-9a-f]{6}\b|#[0-9a-f]{4}\b|#[0-9a-f]{3}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|\b[a-z]+\b/gi;
const colorValue = document.createElement('canvas').getContext('2d');
function normalizeColor(token) {
  if (/^(transparent|currentcolor|none)$/i.test(token) || !CSS.supports('color', token)) return null;
  colorValue.fillStyle = '#000000';
  colorValue.fillStyle = token;
  return colorValue.fillStyle.startsWith('#') ? colorValue.fillStyle : token.toLowerCase();
}
function replaceColors(value, mapColor) {
  return value.replace(colorPattern, (token, offset) => {
    if (/url\([^)]*$/.test(value.slice(0, offset))) return token;
    const key = normalizeColor(token);
    if (!key) return token;
    const replacement = mapColor(key);
    return replacement === key ? token : replacement;
  });
}
function mapSvgColors(doc, mapColor) {
  const properties = ['fill', 'stroke', 'stop-color', 'flood-color', 'lighting-color', 'color'];
  const declarations = /([\w-]+\s*:\s*)([^;{}]+)/g;
  const mapDeclarations = value => value.replace(declarations, (declaration, prefix, color) => (
    properties.includes(prefix.split(':')[0].trim().toLowerCase()) ? prefix + replaceColors(color, mapColor) : declaration
  ));
  for (const node of doc.querySelectorAll('*')) {
    for (const name of properties) {
      if (node.hasAttribute(name)) node.setAttribute(name, replaceColors(node.getAttribute(name), mapColor));
    }
    if (node.hasAttribute('style')) node.setAttribute('style', mapDeclarations(node.getAttribute('style')));
    if (node.localName === 'style') node.textContent = node.textContent.replace(/\{([^{}]*)\}/g, (_, value) => '{' + mapDeclarations(value) + '}');
  }
}
export function inspectSvg(source) {
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
  if (doc.documentElement.localName !== 'svg' || doc.querySelector('parsererror')) throw new Error('SVG 文件格式无效');
  const colors = {};
  mapSvgColors(doc, key => {
    colors[key] = key;
    return key;
  });
  return colors;
}
export function colorPickerValue(value) {
  if (value.startsWith('#')) return value;
  colorValue.fillStyle = value;
  const components = colorValue.fillStyle.match(/\d+(?:\.\d+)?/g);
  return components?.length >= 3 ? '#' + components.slice(0, 3).map(n => Math.round(Number(n)).toString(16).padStart(2, '0')).join('') : '#000000';
}

function mixColor(hex, ratio, target = 255) {
  return '#' + (hex.match(/\w\w/g) ?? []).map(pair => {
    const channel = parseInt(pair, 16);
    return Math.round(channel + (target - channel) * ratio).toString(16).padStart(2, '0');
  }).join('');
}

export function isDarkColor(hex) {
  const [red, green, blue] = hex.slice(1).match(/../g).map(pair => parseInt(pair, 16));
  return red * 0.299 + green * 0.587 + blue * 0.114 < 128;
}

export function themeFromSvgColor(color) {
  return isDarkColor(color) ? color : mixColor(color, 0.54, 0);
}

export function themeTextColor(color) {
  return isDarkColor(color) ? color : mixColor(color, 0.7, 0);
}

export function themeLightColor(color) {
  return isDarkColor(color) ? mixColor(color, 0.91) : color;
}

function textLines(text, maxWidth, measureWidth, characterLimit = Infinity) {
  return text.split('\n').flatMap(paragraph => {
    if (!paragraph) return [''];
    const lines = [];
    let line = '';
    let count = 0;
    for (const char of paragraph) {
      if (line && (count === characterLimit || measureWidth(line + char) > maxWidth)) {
        lines.push(line);
        line = '';
        count = 0;
      }
      line += char;
      count++;
    }
    return [...lines, line];
  });
}

function titleElement(ctx, id, value, family, size, color, x, center, maxWidth) {
  const font = `${id === 'title' ? 750 : 500} ${size}px ${family}`;
  ctx.font = font;
  const measureWidth = id === 'title'
    ? line => {
      const han = line.match(/\p{Script=Han}/gu) ?? [];
      return han.length * size + ctx.measureText(line.replace(/\p{Script=Han}/gu, '')).width;
    }
    : line => ctx.measureText(line).width;
  const lines = textLines(value, maxWidth, measureWidth, id === 'title' ? TITLE_LINE_LIMIT : undefined);
  const width = Math.min(maxWidth, Math.max(12, ...lines.map(line => ctx.measureText(line).width)));
  const lineHeight = Math.ceil(size * 1.22);
  const height = lines.length * lineHeight;
  const left = center ? x - width / 2 : x;
  return { id, lines, font, color, center, lineHeight, width, height, maxWidth, baseX: left, x: left };
}

function fitSubtitleSize(ctx, text, family, size, maxWidth) {
  const lines = text.split('\n');
  const fits = fontSize => {
    ctx.font = `500 ${fontSize}px ${family}`;
    return lines.every(line => ctx.measureText(line).width <= maxWidth);
  };
  if (fits(size)) return size;
  let low = 1;
  let high = size - 1;
  while (low < high) {
    const next = Math.ceil((low + high) / 2);
    if (fits(next)) low = next;
    else high = next - 1;
  }
  return low;
}

const primaryImagePosition = {
  left: [245, 250, 240], top: [WIDTH / 2, 160, 175],
  right: [910, 250, 250],
};

export function shareCropCenter(index, settings) {
  const position = primaryImagePosition[templates[index][2]];
  const firstImage = settings.assets[0];
  if (!position || !firstImage) return WIDTH / 2;
  const offset = firstImage.layouts[index]?.x ?? firstImage.transform.x ?? 0;
  return position[0] + offset;
}

function imageElement(asset, image, index, layout, transforms) {
  const [centerX, centerY, longest] = index === 0
    ? primaryImagePosition[layout]
    : [975 - (index - 1) % 4 * 126, 380 - Math.floor((index - 1) / 4) * 100, 100];
  const scale = (transforms.scale ?? 100) / 100;
  const ratio = longest * scale / Math.max(image.naturalWidth, image.naturalHeight);
  const width = image.naturalWidth * ratio;
  const height = image.naturalHeight * ratio;
  const baseX = centerX - width / 2;
  const baseY = centerY - height / 2;
  return { id: asset.id, image, width, height, baseX, baseY, x: baseX + (transforms.x ?? 0), y: baseY + (transforms.y ?? 0), rotation: transforms.rotation ?? 0, scale: transforms.scale ?? 100 };
}

export async function buildResources(settings) {
  const [logo, background, ...images] = await Promise.all([
    settings.logo ? loadImage(settings.logoImage?.url ?? logoUrl) : null,
    settings.background ? loadImage(settings.background) : null,
    ...settings.assets.map(async asset => {
      if (!asset.svg) {
        const image = await loadImage(asset.url);
        return { light: image, dark: image };
      }
      const lightColors = asset.id === rulerAsset.id && !asset.colors['#ffffff']
        ? { '#ffffff': themeTextColor(settings.theme) }
        : asset.colors;
      const darkColors = Object.fromEntries(Object.entries(asset.colors).map(([original, color]) => [
        original, color && (color !== original || color === settings.theme) ? mixColor(color, 0.7) : color,
      ]));
      const [light, dark] = await Promise.all([
        loadImage(svgUrl(asset.svg, lightColors)),
        loadImage(svgUrl(asset.svg, darkColors)),
      ]);
      return { light, dark };
    }),
  ]);
  return { logo, background, images };
}

function coverAppearance(index, settings, resources) {
  const layout = templates[index][2];
  const photo = layout === 'photo';
  const dark = index % 2 === 1 && !photo;
  const textColor = dark || photo ? '#FFFFFF' : themeTextColor(settings.theme);
  const background = photo ? resources.background : null;
  const opaquePhoto = background && (/^data:image\/jpe?g;base64,\/9j\//i.test(settings.background) || /\/solar-roof\.jpg$/.test(settings.background));
  const lightFill = themeLightColor(settings.theme);
  const darkFill = themeFromSvgColor(settings.theme);
  const fill = opaquePhoto ? null : dark || photo ? darkFill : lightFill;
  const gradient = !photo && settings.gradient
    ? dark ? [mixColor(darkFill, 0.18), darkFill] : [lightFill, mixColor(lightFill, 0.16, 0)]
    : null;
  return {
    layout, photo, dark, textColor, background, fill, gradient,
    titleColor: dark || photo ? textColor : settings.titleColor ?? textColor,
    subtitleColor: dark || photo ? textColor : settings.subtitleColor ?? textColor,
    subtitleSize: index === 7 ? settings.titleSize : settings.subtitleSize,
  };
}

function coverImages(index, settings, resources, { photo, dark }) {
  if (photo) return [];
  return settings.assets.map((asset, assetIndex) => ({
    asset,
    image: resources.images[assetIndex][dark ? 'dark' : 'light'],
    transforms: { ...asset.transform, ...asset.layouts[index] },
  }));
}

export function previewInputs(index, settings, resources) {
  const appearance = coverAppearance(index, settings, resources);
  return [
    appearance.fill, appearance.gradient?.[0], appearance.gradient?.[1],
    appearance.background, appearance.titleColor, appearance.subtitleColor,
    appearance.subtitleSize, settings.titleSize, settings.title, settings.subtitle, settings.font,
    resources.logo, resources.logo ? appearance.textColor : null, resources.logo ? settings.author : null,
    settings.offsets[index],
    ...coverImages(index, settings, resources, appearance).flatMap(({ asset, image, transforms }) => [
      asset.id, image, transforms.x, transforms.y, transforms.scale, transforms.rotation, transforms.transparency,
    ]),
  ];
}

export function drawCover(ctx, index, settings, resources) {
  const appearance = coverAppearance(index, settings, resources);
  const { layout, photo, textColor, background, fill, gradient, titleColor, subtitleColor, subtitleSize } = appearance;
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  if (fill) {
    ctx.fillStyle = fill;
    if (gradient) {
      const radial = ctx.createRadialGradient(WIDTH, HEIGHT, 0, WIDTH, HEIGHT, Math.hypot(WIDTH, HEIGHT));
      radial.addColorStop(0, gradient[0]);
      radial.addColorStop(1, gradient[1]);
      ctx.fillStyle = radial;
    }
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  if (background) {
    const image = background;
    const scale = Math.max(WIDTH / image.naturalWidth, HEIGHT / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    ctx.drawImage(image, (WIDTH - width) / 2, (HEIGHT - height) / 2, width, height);
    const shade = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 0, WIDTH / 2, HEIGHT / 2, Math.hypot(WIDTH, HEIGHT) / 2);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,.5)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  const centered = photo;
  const [x, centerY, maxWidth] = {
    left: [448, 250, 660], top: [WIDTH / 2, 347, 1010],
    right: [88, 250, 650], photo: [WIDTH / 2, 250, 1030],
  }[layout];
  const family = fonts[settings.font];
  const title = titleElement(ctx, 'title', settings.title, family, settings.titleSize, titleColor, x, centered, TITLE_WRAP_WIDTH);
  const fittedSubtitleSize = index === 7
    ? fitSubtitleSize(ctx, settings.subtitle, family, subtitleSize, maxWidth)
    : subtitleSize;
  const subtitle = titleElement(ctx, 'subtitle', settings.subtitle, family, fittedSubtitleSize, subtitleColor, x, centered, maxWidth);
  if (layout === 'top') {
    const left = x - Math.max(title.width, subtitle.width) / 2;
    title.x = title.baseX = left;
    subtitle.x = subtitle.baseX = left;
  }
  const gap = 14;
  const textHeight = title.height + subtitle.height + gap;
  let y = Math.max(0, Math.min(centerY - textHeight / 2, HEIGHT - textHeight - 20));
  const offsets = settings.offsets[index] ?? {};
  const elements = [];

  coverImages(index, settings, resources, appearance).forEach(({ asset, image, transforms }, assetIndex) => {
    const element = imageElement(asset, image, assetIndex, layout, transforms);
    if (layout === 'top' && assetIndex === 0 && title.lines.length > 1) {
      element.baseY = Math.max(0, Math.min(element.baseY, y - element.height - 12));
      element.y = element.baseY + (transforms.y ?? 0);
    }
    elements.push(element);
    ctx.save();
    ctx.globalAlpha = 1 - (transforms.transparency ?? 0) / 100;
    ctx.translate(element.x + element.width / 2, element.y + element.height / 2);
    ctx.rotate(element.rotation * Math.PI / 180);
    ctx.drawImage(element.image, -element.width / 2, -element.height / 2, element.width, element.height);
    ctx.restore();
  });

  for (const element of [title, subtitle]) {
    element.baseY = y;
    element.y = y + (offsets[element.id]?.y ?? 0);
    element.x += offsets[element.id]?.x ?? 0;
    y += element.height + gap;
    elements.push(element);
    ctx.save();
    if (background) {
      ctx.shadowColor = 'rgba(0, 0, 0, .65)';
      ctx.shadowBlur = 13;
      ctx.shadowOffsetY = 3;
    }
    ctx.fillStyle = element.color;
    ctx.font = element.font;
    ctx.textBaseline = 'middle';
    ctx.textAlign = element.center ? 'center' : 'left';
    element.lines.forEach((line, row) => ctx.fillText(line, element.x + (element.center ? element.width / 2 : 0), element.y + (row + 0.5) * element.lineHeight, element.maxWidth));
    ctx.restore();
  }

  if (resources.logo) {
    const { naturalWidth, naturalHeight } = resources.logo;
    const scale = 52 / Math.max(naturalWidth, naturalHeight);
    const width = naturalWidth * scale;
    const height = naturalHeight * scale;
    ctx.drawImage(resources.logo, 35 + (52 - width) / 2, 22 + (52 - height) / 2, width, height);
    ctx.font = '650 27px system-ui';
    ctx.fillStyle = textColor;
    ctx.textBaseline = 'middle';
    ctx.fillText(settings.author, 91, 48, WIDTH - 126);
  }
  return elements;
}

export function bounds(element, x = element.x, y = element.y) {
  const { width, height, rotation = 0 } = element;
  const angle = rotation * Math.PI / 180;
  const visualWidth = Math.abs(width * Math.cos(angle)) + Math.abs(height * Math.sin(angle));
  const visualHeight = Math.abs(width * Math.sin(angle)) + Math.abs(height * Math.cos(angle));
  return { x: x + (width - visualWidth) / 2, y: y + (height - visualHeight) / 2, width: visualWidth, height: visualHeight };
}

export function snapPosition(element, x, y, others, threshold) {
  const rect = bounds(element, x, y);
  const targets = [{ x: 0, y: 0, width: WIDTH, height: HEIGHT }, ...others.map(other => bounds(other))];
  const result = { x, y, guides: {} };
  for (const [axis, size] of [['x', 'width'], ['y', 'height']]) {
    let nearest = threshold;
    for (const target of targets) {
      for (const sourceEdge of [rect[axis], rect[axis] + rect[size]]) {
        for (const targetEdge of [target[axis], target[axis] + target[size]]) {
          const distance = targetEdge - sourceEdge;
          if (Math.abs(distance) < nearest) {
            nearest = Math.abs(distance);
            result[axis] = (axis === 'x' ? x : y) + distance;
            result.guides[axis] = targetEdge;
          }
        }
      }
    }
  }
  return result;
}

async function renderPng(index, settings, resources) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  drawCover(canvas.getContext('2d'), index, settings, resources);
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('无法生成 PNG')), 'image/png');
  });
}

function save(blob, filename) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export async function downloadCovers(settings, index) {
  await document.fonts.ready;
  const resources = await buildResources(settings);
  if (index !== undefined) {
    save(await renderPng(index, settings, resources), `cover-0${index + 1}.png`);
    return;
  }
  const files = Object.fromEntries(await Promise.all(templates.map(async (_, i) => {
    const blob = await renderPng(i, settings, resources);
    return [`cover-0${i + 1}.png`, new Uint8Array(await blob.arrayBuffer())];
  })));
  save(new Blob([zipSync(files, { level: 0 })], { type: 'application/zip' }), 'wechat-covers.zip');
}

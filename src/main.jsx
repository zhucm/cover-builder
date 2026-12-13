import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { WIDTH, HEIGHT, templates, fonts, buildResources, drawCover, previewInputs, shareCropCenter, bounds, snapPosition, downloadCovers, inspectSvg, colorPickerValue, loadImage, svgUrl, isDarkColor, themeFromSvgColor, themeTextColor, themeLightColor, defaultLogoUrl, rulerAsset } from './cover.js';
import './styles.css';

const exampleBackground = import.meta.env.BASE_URL + 'solar-roof.jpg';
const isPhotoLayout = index => templates[index][2] === 'photo';
const clampCrop = x => Math.max(0, Math.min(WIDTH - HEIGHT, x));
const themes = [
  { name: '深海蓝', color: '#153b68' },
  { name: '潮汐青', color: '#14645e' },
  { name: '鸢尾紫', color: '#684782' },
  { name: '樱桃酒红', color: '#752c42' },
  { name: '可可棕', color: '#6b4a3c' },
  { name: '米白', color: '#faf6ef' },
];
const initial = {
  title: '高度计算器',
  subtitle: '这是一道简单的三角函数题',
  font: '黑体',
  theme: themes[0].color,
  gradient: false,
  titleSize: 96,
  subtitleSize: 36,
  titleColor: null,
  subtitleColor: null,
  logo: true,
  logoImage: null,
  author: 'Charming',
  background: exampleBackground,
  backgroundName: '屋顶光伏 · 示例图片',
  assets: [rulerAsset],
  offsets: {},
};

const paths = {
  layers: 'M12 3 3 8l9 5 9-5-9-5ZM3 12l9 5 9-5M3 16l9 5 9-5',
  download: 'M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4',
  maximize: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  settings: 'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
  plus: 'M12 5v14M5 12h14',
  cursor: 'm5 3 14 9-7 1-3 7L5 3Z',
  check: 'm5 12 4 4L19 6',
  close: 'm6 6 12 12M18 6 6 18',
  reset: 'M4 10a8 8 0 1 1 2 7M4 4v6h6',
  chevron: 'm6 9 6 6 6-6',
};

function Icon({ name, size = 17 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

function Toggle({ checked, onChange, children }) {
  return <label className="toggle-row"><span>{children}</span><input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} /><span className="switch" aria-hidden="true" /></label>;
}

function ColorInput({ value, onChange, ...attributes }) {
  const control = useRef(null);
  const frame = useRef(null);
  const applyColor = useRef(onChange);

  useLayoutEffect(() => {
    applyColor.current = onChange;
    if (frame.current === null && control.current.value !== value) control.current.value = value;
  }, [value, onChange]);

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  return <input {...attributes} ref={control} type="color" defaultValue={value} onChange={() => {
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      applyColor.current(control.current.value);
    });
  }} />;
}

const fontOptions = Object.keys(fonts);

function FontMenu({ value, onChange }) {
  const trigger = useRef(null);
  const menu = useRef(null);
  const [highlight, setHighlight] = useState(null);
  const open = highlight !== null;

  useLayoutEffect(() => {
    if (open) menu.current.children[highlight].focus();
  }, [open, highlight]);

  const close = () => {
    setHighlight(null);
    trigger.current.focus();
  };
  const choose = font => {
    onChange(font);
    close();
  };
  return <div className="font-picker" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setHighlight(null);
  }}>
    <div className="field-label" id="font-label">标题字体</div>
    <button ref={trigger} type="button" id="font" className="font-trigger" aria-labelledby="font-label font-value"
      aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? 'font-menu' : undefined}
      onClick={() => setHighlight(open ? null : fontOptions.indexOf(value))}
      onKeyDown={event => {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        event.preventDefault();
        setHighlight(fontOptions.indexOf(value));
      }}>
      <span id="font-value" style={{ fontFamily: fonts[value] }}>{value}</span>
      <Icon name="chevron" size={15} />
    </button>
    {open && <ul ref={menu} className="font-menu" id="font-menu" role="listbox" aria-labelledby="font-label" onKeyDown={event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        choose(fontOptions[highlight]);
      } else if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        const last = fontOptions.length - 1;
        if (event.key === 'Home') setHighlight(0);
        else if (event.key === 'End') setHighlight(last);
        else setHighlight(Math.max(0, Math.min(last, highlight + (event.key === 'ArrowUp' ? -1 : 1))));
      }
    }}>
      {fontOptions.map((font, index) => <li key={font} role="option" aria-selected={value === font}
        tabIndex={index === highlight ? 0 : -1} onClick={() => choose(font)}>
        <span style={{ fontFamily: fonts[font] }}>{font}</span>
        {font === value && <Icon name="check" size={15} />}
      </li>)}
    </ul>}
  </div>;
}

function TitleControls({ id, label, settings, change }) {
  const sizeKey = id + 'Size';
  const colorKey = id + 'Color';
  const [sizeDraft, setSizeDraft] = useState(String(settings[sizeKey]));
  return <div className="title-control">
    <label className="field-label" htmlFor={id}>{label}</label>
    <textarea id={id} rows="1" value={settings[id]} onChange={event => change(id, event.target.value)} />
    <div className="title-options">
      <label className="compact"><span>字号</span><input type="number" aria-label={label + '字号'} min="12" max="180" value={sizeDraft} onChange={event => {
        setSizeDraft(event.target.value);
        if (event.target.value && event.target.validity.valid) change(sizeKey, Number(event.target.value));
      }} onBlur={() => setSizeDraft(String(settings[sizeKey]))} /><span>px</span></label>
      <div className="compact color-setting"><label><span>浅底文字色</span><ColorInput aria-label={label + '颜色'} value={settings[colorKey] ?? themeTextColor(settings.theme)} onChange={color => change(colorKey, color)} /></label>{settings[colorKey] && <button type="button" className="icon-button" title="恢复自动配色" onClick={() => change(colorKey, null)}><Icon name="reset" size={14} /></button>}</div>
    </div>
  </div>;
}

function CoverCard({ index, settings, resources, active, selection, onSelect, updatePosition, updateAssetTransform, onDownload }) {
  const canvas = useRef(null);
  const shareCanvas = useRef(null);
  const shareDrag = useRef(null);
  const [cropAdjustment, setCropAdjustment] = useState(null);
  const firstImageId = isPhotoLayout(index) ? null : settings.assets[0]?.id ?? null;
  const autoCropX = clampCrop(shareCropCenter(index, settings) - HEIGHT / 2);
  const cropX = clampCrop(autoCropX + (cropAdjustment?.imageId === firstImageId ? cropAdjustment.offset : 0));
  const selectionBox = useRef(null);
  const handleLayer = useRef(null);
  const elements = useRef([]);
  const previousPreview = useRef(null);
  const drag = useRef(null);
  const [guides, setGuides] = useState({});
  const [name, tone] = templates[index];

  useLayoutEffect(() => {
    if (!resources) return;
    const inputs = previewInputs(index, settings, resources);
    const previous = previousPreview.current;
    const changed = !previous || inputs.length !== previous.inputs.length || inputs.some((input, i) => input !== previous.inputs[i]);
    if (changed) elements.current = drawCover(canvas.current.getContext('2d'), index, settings, resources);
    if (changed || cropX !== previous.cropX) {
      const context = shareCanvas.current.getContext('2d');
      context.clearRect(0, 0, HEIGHT, HEIGHT);
      context.drawImage(canvas.current, cropX, 0, HEIGHT, HEIGHT, 0, 0, HEIGHT, HEIGHT);
    }
    previousPreview.current = { inputs, cropX };
    const outline = active && elements.current.find(element => element.id === selection);
    const style = selectionBox.current.style;
    style.display = outline ? 'block' : 'none';
    handleLayer.current.style.display = outline?.image ? 'block' : 'none';
    if (!outline) return;
    style.left = outline.x / WIDTH * 100 + '%';
    style.top = outline.y / HEIGHT * 100 + '%';
    style.width = outline.width / WIDTH * 100 + '%';
    style.height = outline.height / HEIGHT * 100 + '%';
    style.transform = `rotate(${outline.rotation ?? 0}deg)`;
    if (outline.image) {
      const angle = outline.rotation * Math.PI / 180;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const halfWidth = outline.width / 2;
      const halfHeight = outline.height / 2;
      const handles = [
        [-halfWidth, -halfHeight], [halfWidth, -halfHeight],
        [-halfWidth, halfHeight], [halfWidth, halfHeight], [0, -halfHeight - 44],
      ];
      handles.forEach(([x, y], i) => {
        const handle = handleLayer.current.children[i];
        const left = outline.x + halfWidth + x * cos - y * sin;
        const top = outline.y + halfHeight + x * sin + y * cos;
        handle.style.left = `clamp(8px, ${left / WIDTH * 100}%, calc(100% - 8px))`;
        handle.style.top = `clamp(8px, ${top / HEIGHT * 100}%, calc(100% - 8px))`;
      });
    }
  }, [settings, resources, index, active, selection, cropX]);

  const moveCrop = x => setCropAdjustment({ imageId: firstImageId, offset: clampCrop(x) - autoCropX });
  const startCrop = event => {
    if (event.button !== 0) return;
    const width = event.currentTarget.getBoundingClientRect().width;
    if (!width) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    shareDrag.current = { clientX: event.clientX, cropX, scale: HEIGHT / width };
  };
  const dragCrop = event => {
    const start = shareDrag.current;
    if (start) moveCrop(start.cropX - (event.clientX - start.clientX) * start.scale);
  };
  const stopCrop = () => { shareDrag.current = null; };

  const point = event => {
    const rect = canvas.current.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * WIDTH / rect.width, y: (event.clientY - rect.top) * HEIGHT / rect.height, scale: WIDTH / rect.width };
  };
  const hit = ({ x, y }) => elements.current.findLast(element => {
    const box = bounds(element);
    return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
  });
  const start = event => {
    if (event.button !== 0) return;
    const position = point(event);
    const element = hit(position);
    onSelect(index, element?.id ?? null);
    if (!element) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { element, position, others: elements.current.filter(other => other.id !== element.id) };
  };
  const move = event => {
    const position = point(event);
    const startDrag = drag.current;
    if (!startDrag) {
      event.currentTarget.style.cursor = hit(position) ? 'grab' : 'default';
      return;
    }
    const { element, others } = startDrag;
    const x = Math.min(WIDTH - 12, Math.max(12 - element.width, element.x + position.x - startDrag.position.x));
    const y = Math.min(HEIGHT - 12, Math.max(12 - element.height, element.y + position.y - startDrag.position.y));
    const snapped = snapPosition(element, x, y, others, 5 * position.scale);
    setGuides(snapped.guides);
    updatePosition(index, element.id, { x: Math.round(snapped.x - element.baseX), y: Math.round(snapped.y - element.baseY) });
  };
  const stop = () => {
    drag.current = null;
    setGuides({});
  };
  const startTransform = (event, mode) => {
    if (event.button !== 0) return;
    const element = elements.current.find(item => item.id === selection);
    if (!element?.image) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const position = point(event);
    const center = { x: element.x + element.width / 2, y: element.y + element.height / 2 };
    drag.current = { mode, element, center, x: position.x - center.x, y: position.y - center.y };
  };
  const moveTransform = event => {
    const gesture = drag.current;
    if (!gesture?.mode) return;
    const { element, center, x, y } = gesture;
    const position = point(event);
    const nextX = position.x - center.x;
    const nextY = position.y - center.y;
    if (gesture.mode === 'rotate') {
      const degrees = (Math.atan2(nextY, nextX) - Math.atan2(y, x)) * 180 / Math.PI;
      const rotation = Math.round(element.rotation + degrees);
      updateAssetTransform(index, element.id, { rotation: ((rotation + 540) % 360) - 180 });
    } else {
      const ratio = (nextX * x + nextY * y) / Math.max(1, x * x + y * y);
      updateAssetTransform(index, element.id, { scale: Math.max(0.1, element.scale * ratio) });
    }
  };
  const transformHandle = (mode, label, className) => (
    <button key={className} type="button" className={className} aria-label={label} title={label}
      onPointerDown={event => startTransform(event, mode)} onPointerMove={moveTransform}
      onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
      onKeyDown={event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.preventDefault();
        const element = elements.current.find(item => item.id === selection);
        if (!element?.image) return;
        const increment = event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -5 : 5;
        const patch = mode === 'rotate'
          ? { rotation: ((element.rotation + increment + 540) % 360) - 180 }
          : { scale: Math.max(0.1, element.scale * (1 + increment / 100)) };
        updateAssetTransform(index, element.id, patch);
      }}
    />
  );
  return <article className={'cover-card' + (active ? ' active-card' : '')}>
    <header className="card-heading">
      <span className="card-index">{String(index + 1).padStart(2, '0')}</span>
      <h3>{name}</h3><span className={'tag ' + (index < 6 && index % 2 ? 'tag-dark' : '')}>{tone}</span>
      <button type="button" className="icon-button card-download" title={`下载封面 ${index + 1}`} aria-label={`下载封面 ${index + 1}`} onClick={() => onDownload(index)}><Icon name="download" size={18} /></button>
    </header>
    <div className="cover-previews">
      <figure className="preview-figure">
        <div className="canvas-shell">
          <canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-label={`封面 ${index + 1}，${name}，${tone}`} onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} />
          <div className="selection-clip"><div className="selection" ref={selectionBox} /></div>
          <div className="transform-handles" ref={handleLayer}>
            {active && selection && selection !== 'title' && selection !== 'subtitle' && <>
              {transformHandle('scale', '从左上角缩放图片', 'transform-handle handle-nw')}
              {transformHandle('scale', '从右上角缩放图片', 'transform-handle handle-ne')}
              {transformHandle('scale', '从左下角缩放图片', 'transform-handle handle-sw')}
              {transformHandle('scale', '从右下角缩放图片', 'transform-handle handle-se')}
              {transformHandle('rotate', '旋转图片', 'transform-handle handle-rotate')}
            </>}
          </div>
          {guides.x !== undefined && <div className="guide guide-x" style={{ left: guides.x / WIDTH * 100 + '%' }} />}
          {guides.y !== undefined && <div className="guide guide-y" style={{ top: guides.y / HEIGHT * 100 + '%' }} />}
        </div>
        <figcaption>文章封面图</figcaption>
      </figure>
      <figure className="preview-figure">
        <canvas ref={shareCanvas} className="share-canvas" width={HEIGHT} height={HEIGHT}
          role="slider" tabIndex={0} aria-label={`封面 ${index + 1} 的转发卡片取景`} aria-valuemin={0}
          aria-valuemax={WIDTH - HEIGHT} aria-valuenow={Math.round(cropX)} title="拖动调整转发卡片取景"
          onPointerDown={startCrop} onPointerMove={dragCrop} onPointerUp={stopCrop}
          onPointerCancel={stopCrop} onLostPointerCapture={stopCrop}
          onKeyDown={event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            if (event.key === 'Home') moveCrop(0);
            else if (event.key === 'End') moveCrop(WIDTH - HEIGHT);
            else moveCrop(cropX + (event.key === 'ArrowLeft' ? -20 : 20));
          }}
        />
        <figcaption>转发卡片缩略图</figcaption>
      </figure>
    </div>
  </article>;
}

function FullscreenPreview({ settings, resources, gallery, onClose, onDownload, exporting }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    return () => { if (modal.open) modal.close(); };
  }, []);

  useLayoutEffect(() => {
    for (const [selector, sourceSelector] of [
      ['.article-preview-image canvas', '.canvas-shell canvas'],
      ['.share-preview-image', '.share-canvas'],
    ]) {
      const sources = gallery.current.querySelectorAll(sourceSelector);
      dialog.current.querySelectorAll(selector).forEach((canvas, index) => {
        const context = canvas.getContext('2d');
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(sources[index], 0, 0);
      });
    }
  }, [settings, resources, gallery]);

  const dismiss = () => {
    dialog.current.close();
    onClose();
  };
  return <dialog ref={dialog} className="fullscreen-preview" aria-label="全屏封面预览"
    onClick={dismiss} onCancel={event => { event.preventDefault(); dismiss(); }}>
    <div className="fullscreen-grid">
      {templates.map(([name, tone], index) => <div className="fullscreen-cover" key={index}>
        <div className="fullscreen-pair" role="group" aria-label={`布局 ${index + 1}，${name}，${tone}`}>
          <article className="context-card article-preview-card" aria-label="文章卡片">
            <h3 className="context-title" title={settings.title}>{settings.title}</h3>
            <div className="article-preview-image">
              <canvas width={WIDTH} height={HEIGHT} aria-label={`文章封面 ${index + 1}`} />
              <button type="button" className="fullscreen-download" aria-label={`下载全屏封面 ${index + 1}`}
                title="下载封面" aria-disabled={exporting} onClick={event => {
                  event.stopPropagation();
                  if (!exporting) onDownload(index);
                }}>
                <Icon name="download" />
              </button>
            </div>
            <p className="context-source">{settings.author}</p>
          </article>
          <article className="context-card share-preview-card" aria-label="朋友圈转发">
            <p className="share-preview-author"><Icon name="layers" size={13} />{settings.author}</p>
            <div className="share-preview-content">
              <canvas className="share-preview-image" width={HEIGHT} height={HEIGHT} aria-label={`转发缩略图 ${index + 1}`} />
              <h3 className="context-title" title={settings.title}>{settings.title}</h3>
            </div>
            <p className="context-source" title="公众号.CharmingCoding">公众号.CharmingCoding</p>
          </article>
        </div>
      </div>)}
    </div>
  </dialog>;
}

function readDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('读取文件失败'));
    reader.readAsDataURL(file);
  });
}

function App() {
  const [settings, setSettings] = useState(initial);
  const [resources, setResources] = useState(null);
  const gallery = useRef(null);
  const logoUpload = useRef(0);
  const [selectedCard, setSelectedCard] = useState(0);
  const [selection, setSelection] = useState(null);
  const [assetId, setAssetId] = useState(rulerAsset.id);
  const [syncTransforms, setSyncTransforms] = useState(true);
  const [syncColors, setSyncColors] = useState(true);
  const [notice, setNotice] = useState('');
  const [exporting, setExporting] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    let current = true;
    buildResources(settings).then(result => {
      if (current) setResources({ settings, result });
    }).catch(error => {
      if (current) setNotice(error.message);
    });
    return () => { current = false; };
  }, [settings]);

  function change(key, value) {
    setSettings(state => {
      const linkedColor = key === 'theme' || ((key === 'titleColor' || key === 'subtitleColor') && value && isDarkColor(value));
      if (!linkedColor) return { ...state, [key]: value };
      return {
        ...state,
        theme: value,
        titleColor: state.titleColor && isDarkColor(state.titleColor) ? themeTextColor(value) : state.titleColor,
        subtitleColor: state.subtitleColor && isDarkColor(state.subtitleColor) ? themeTextColor(value) : state.subtitleColor,
        [key]: value,
      };
    });
  }
  const select = (index, id) => {
    setSelectedCard(index);
    setSelection(id);
    if (isPhotoLayout(index)) setAssetId(null);
    else if (id && id !== 'title' && id !== 'subtitle') setAssetId(id);
  };

  function selectAsset(id) {
    setAssetId(id);
    setSelection(id);
    setSelectedCard(index => isPhotoLayout(index) ? 0 : index);
  }

  function updateAssetTransform(index, id, patch) {
    const synchronize = syncTransforms && (Object.hasOwn(patch, 'scale') || Object.hasOwn(patch, 'rotation'));
    setSettings(state => ({
      ...state,
      assets: state.assets.map(asset => {
        if (asset.id !== id) return asset;
        if (!synchronize) return { ...asset, layouts: { ...asset.layouts, [index]: { ...asset.layouts[index], ...patch } } };
        const layouts = Object.fromEntries(Object.entries(asset.layouts).map(([key, transform]) => [
          key, Object.fromEntries(Object.entries(transform).filter(([property]) => !Object.hasOwn(patch, property))),
        ]));
        return { ...asset, transform: { ...asset.transform, ...patch }, layouts };
      }),
    }));
  }

  function updateSvgColors(id, colors, theme) {
    setSettings(state => ({
      ...state,
      ...(theme ? { theme, titleColor: null, subtitleColor: null } : {}),
      assets: state.assets.map(asset => asset.id === id ? { ...asset, colors } : asset),
    }));
  }

  function updatePosition(index, id, patch) {
    if (id !== 'title' && id !== 'subtitle') {
      updateAssetTransform(index, id, patch);
      return;
    }
    setSettings(state => ({
      ...state,
      offsets: { ...state.offsets, [index]: { ...state.offsets[index], [id]: patch } },
    }));
  }

  async function uploadBackground(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      const background = await readDataUrl(file);
      await loadImage(background);
      setSettings(state => ({ ...state, background, backgroundName: file.name }));
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function uploadLogo(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const request = ++logoUpload.current;
    try {
      const url = await readDataUrl(file);
      await loadImage(url);
      if (request === logoUpload.current) change('logoImage', { url, name: file.name });
    } catch (error) {
      if (request === logoUpload.current) setNotice(error.message);
    }
  }

  async function uploadAssets(event) {
    const files = Array.from(event.target.files);
    event.target.value = '';
    if (!files.length) return;
    const results = await Promise.allSettled(files.map(async file => {
      const svg = /\.svg$/i.test(file.name) || file.type === 'image/svg+xml' ? await file.text() : null;
      const colors = svg ? inspectSvg(svg) : null;
      const url = svg ? svgUrl(svg, colors) : await readDataUrl(file);
      await loadImage(url);
      return { id: crypto.randomUUID(), name: file.name, svg, colors, url, transform: {}, layouts: {} };
    }));
    const images = results.filter(result => result.status === 'fulfilled').map(result => result.value);
    setSettings(state => ({ ...state, assets: [...state.assets, ...images] }));
    if (images.length) selectAsset(images[0].id);
    if (images.length !== files.length) setNotice('部分图片无法读取，请检查文件格式。');
  }

  async function runDownload(index) {
    if (exporting) return;
    try {
      setExporting(true);
      await downloadCovers(settings, index);
      setNotice(index === undefined ? '已生成 8 张封面的 ZIP 文件' : '已生成 PNG 封面');
    } catch (error) {
      setNotice(error.message);
    } finally {
      setExporting(false);
    }
  }

  const activeAsset = settings.assets.find(asset => asset.id === assetId);
  const transparency = activeAsset?.layouts[selectedCard]?.transparency ?? activeAsset?.transform.transparency ?? 0;
  return <>
    <header className="topbar">
      <div className="brand">
        <span className="brand-icon"><Icon name="layers" size={23} /></span>
        <div><p>Cover Builder</p><h1>微信公众号封面生成器</h1></div>
      </div>
      <div className="topbar-actions">
        <button className="button preview-action" type="button" aria-label="封面预览" aria-haspopup="dialog"
          title="封面预览" disabled={!resources} onClick={() => setFullscreen(true)}><Icon name="maximize" /><span>封面预览</span></button>
        <button className="button primary" type="button" disabled={exporting} onClick={() => runDownload()}><Icon name="download" />{exporting ? '正在导出…' : '打包下载'}<span className="zip-label">ZIP</span></button>
      </div>
    </header>
    <main className="workspace">
      <div className="gallery" ref={gallery}>
        <header className="gallery-heading"><div><h2><Icon name="grid" size={18} />封面预览</h2><p><Icon name="cursor" size={15} />拖动方图预览转发取景</p></div><div className="gallery-meta"><span>8 种布局</span><span>1175 × 500 px</span></div></header>
        <div className="cover-grid">
          {templates.map((_, index) => <CoverCard key={index} index={index} settings={resources?.settings ?? settings} resources={resources?.result} active={index === selectedCard} selection={selection} onSelect={select} updatePosition={updatePosition} updateAssetTransform={updateAssetTransform} onDownload={runDownload} />)}
        </div>
      </div>
      <aside className="settings" aria-label="参数设置">
        <header className="settings-heading"><Icon name="settings" size={19} /><h2>参数设置</h2></header>
        <section className="settings-section" aria-label="标题文字">
          <FontMenu value={settings.font} onChange={font => change('font', font)} />
          <TitleControls id="title" label="主标题" settings={settings} change={change} />
          <TitleControls id="subtitle" label="副标题" settings={settings} change={change} />
        </section>
        <section className="settings-section" aria-label="背景与品牌">
          <div className="theme-options">
            <div className="field-label">主题色<span>{themes.find(theme => theme.color === settings.theme)?.name ?? settings.theme.toUpperCase()}</span></div>
            <label className="gradient-option"><input type="checkbox" checked={settings.gradient} onChange={event => change('gradient', event.target.checked)} />径向渐变</label>
          </div>
          <div className="swatches">
            {themes.map(({ name, color }) => <button type="button" className={'swatch' + (settings.theme === color ? ' chosen' : '')}
              key={color} style={{ '--swatch': themeLightColor(color) }} aria-label={name} title={`${name} · ${color.toUpperCase()}`}
              aria-pressed={settings.theme === color} onClick={() => change('theme', color)}>
              {settings.theme === color && <Icon name="check" size={15} />}
            </button>)}
            <label className="custom-swatch" title="自定义主题色"><Icon name="plus" size={15} /><ColorInput aria-label="自定义主题色" value={settings.theme} onChange={color => change('theme', color)} /></label>
          </div>
          <div className="field-label background-label">背景图片<span>照片模板</span></div>
          <div className="background-picker">
            {settings.background && <img src={settings.background} alt="" />}
            <span title={settings.backgroundName}>{settings.backgroundName || '未添加背景'}</span>
            <label className="upload-link">{settings.background ? '更换' : '上传'}<input type="file" accept="image/*" aria-label="上传背景图片" onChange={uploadBackground} /></label>
            {settings.background && <button className="icon-button" aria-label="移除背景图片" onClick={() => setSettings(state => ({ ...state, background: null, backgroundName: '' }))}><Icon name="close" size={14} /></button>}
          </div>
          <div className="brand-options">
            <input className="author-input" type="text" aria-label="作者名称" placeholder="作者名称"
              value={settings.author} onChange={event => change('author', event.target.value)} />
            <Toggle checked={settings.logo} onChange={value => change('logo', value)}>显示 Logo 与作者</Toggle>
          </div>
          <div className="background-picker logo-picker">
            <img src={settings.logoImage?.url ?? defaultLogoUrl} alt="" />
            <span title={settings.logoImage?.name}>{settings.logoImage?.name ?? '默认 Logo'}</span>
            <label className="upload-link">{settings.logoImage ? '更换 Logo' : '上传 Logo'}
              <input type="file" accept="image/*" aria-label="上传 Logo 图片" onChange={uploadLogo} />
            </label>
            {settings.logoImage && <button type="button" className="icon-button" title="恢复默认 Logo" aria-label="恢复默认 Logo" onClick={() => {
              logoUpload.current++;
              change('logoImage', null);
            }}><Icon name="reset" size={14} /></button>}
          </div>
        </section>
        <section className="settings-section" aria-label="图片元素">
          <label className="upload-button"><Icon name="plus" size={16} />添加图片<input type="file" accept="image/*,.svg" multiple aria-label="添加图片元素" onChange={uploadAssets} /></label>
          <Toggle checked={syncTransforms} onChange={setSyncTransforms}>同步缩放与旋转</Toggle>
          {settings.assets.length > 0 && <div className="asset-list">
            {settings.assets.map(asset => <div key={asset.id} className={'asset-row' + (asset.id === assetId ? ' selected-asset' : '')}><button type="button" className="asset-name" onClick={() => selectAsset(asset.id)}><Icon name="image" size={15} /><span title={asset.name}>{asset.name}</span></button><button className="icon-button" aria-label={`移除 ${asset.name}`} onClick={() => {
              setSettings(state => ({ ...state, assets: state.assets.filter(item => item.id !== asset.id) }));
              if (assetId === asset.id) { setAssetId(null); setSelection(null); }
            }}><Icon name="close" size={15} /></button></div>)}
          </div>}
          {activeAsset && <div className="asset-settings">
            <label className="transparency-control">
              <span>透明度</span>
              <input type="range" min="0" max="100" value={transparency} onChange={event => updateAssetTransform(selectedCard, assetId, { transparency: Number(event.target.value) })} />
              <output>{transparency}%</output>
            </label>
            {activeAsset.colors && Object.keys(activeAsset.colors).length > 0 && <>
            <Toggle checked={syncColors} onChange={setSyncColors}>同步封面配色</Toggle>
            <div className="svg-colors"><span>SVG 颜色</span>{Object.entries(activeAsset.colors).map(([original, color]) => <ColorInput key={activeAsset.id + original} title={original} aria-label={`替换 SVG 颜色 ${original}`} value={colorPickerValue(color ?? (selectedCard < 6 && selectedCard % 2 === 0 ? themeTextColor(settings.theme) : original))} onChange={color => {
              updateSvgColors(assetId, { ...activeAsset.colors, [original]: color }, syncColors ? themeFromSvgColor(color) : undefined);
            }} />)}{activeAsset.id === rulerAsset.id && activeAsset.colors['#ffffff'] && <button className="icon-button" aria-label="恢复直尺自动配色" onClick={() => updateSvgColors(assetId, rulerAsset.colors)}><Icon name="reset" size={14} /></button>}</div>
            </>}
          </div>}
        </section>
      </aside>
    </main>
    {fullscreen && resources && <FullscreenPreview settings={resources.settings} resources={resources.result} gallery={gallery}
      onClose={() => setFullscreen(false)} onDownload={runDownload} exporting={exporting} />}
    {notice && <div className="notice" role="status">{notice}<button type="button" className="icon-button" aria-label="关闭提示" onClick={() => setNotice('')}><Icon name="close" size={16} /></button></div>}
  </>;
}

createRoot(document.getElementById('root')).render(<App />);

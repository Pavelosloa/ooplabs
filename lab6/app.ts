// Lab 6: Design Patterns — Adapter, Observer, Command
// Extends Lab 5 with three design patterns

// SIGNATURE VERIFICATION

const SECRET_KEY = 'ksenia-dmitrievna-❤️';

function hexToBytes(hex: string): ArrayBuffer {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) { bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16); }
  return bytes.buffer as ArrayBuffer;
}

async function verifySignature(code: string, timestamp: number, signature: string): Promise<boolean> {
  try {
    const encoder = new TextEncoder();
    const keyData = encoder.encode(SECRET_KEY);
    const data = encoder.encode(code + timestamp.toString());
    const now = Date.now();
    const ageMs = now - timestamp;
    if (ageMs > 365 * 24 * 60 * 60 * 1000) return false;
    if (timestamp > now + 24 * 60 * 60 * 1000) return false;
    const key = await crypto.subtle.importKey('raw', keyData, { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    return crypto.subtle.verify('HMAC', key, hexToBytes(signature), data);
  } catch (e) { console.error('Sig verify error:', e); return false; }
}

function parsePluginSignature(content: string): { code: string; signature: string; timestamp: number; name: string } | null {
  const m = content.match(/\/\*\s*SIGNATURE:\s*({[\s\S]*?})\s*\*\//);
  if (!m) return null;
  try { const meta = JSON.parse(m[1]); return { code: content.substring(content.indexOf('*/', m.index!) + 2).trim(), signature: meta.hash, timestamp: meta.timestamp, name: meta.name || 'unknown' }; }
  catch { return null; }
}

// OBSERVER PATTERN — EventEmitter
// Enables decoupled notifications: UI subscribes to events rather than being polled.
// Appropriate because multiple UI sections react to the same data changes (list, hierarchy, plugins).

type Listener = (...args: any[]) => void;

class EventEmitter {
  private listeners: Map<string, Listener[]> = new Map();

  on(event: string, listener: Listener): void {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event)!.push(listener);
  }

  off(event: string, listener: Listener): void {
    const arr = this.listeners.get(event);
    if (arr) { const idx = arr.indexOf(listener); if (idx >= 0) arr.splice(idx, 1); }
  }

  emit(event: string, ...args: any[]): void {
    const arr = this.listeners.get(event);
    if (arr) { for (const fn of arr) fn(...args); }
  }
}

// BIRD HIERARCHY

abstract class Bird {
  static registry: Map<string, new (...args: any[]) => Bird> = new Map();
  name: string; age: number; weight: number;
  constructor(name: string, age: number, weight: number) { this.name = name; this.age = age; this.weight = weight; }
  abstract getType(): string;
  toJSON(): any { return { type: this.getType(), name: this.name, age: this.age, weight: this.weight }; }
  static fromJSON(data: any): Bird {
    const ctor = Bird.registry.get(data.type);
    if (!ctor) throw new Error(`Unknown bird type: ${data.type}`);
    return new (ctor as any)(data);
  }
  static registerType(type: string, ctor: new (...args: any[]) => Bird): void { Bird.registry.set(type, ctor); }
}

abstract class FlyingBird extends Bird {
  wingspan: number;
  constructor(name: string, age: number, weight: number, wingspan: number) { super(name, age, weight); this.wingspan = wingspan; }
  toJSON(): any { return { ...super.toJSON(), wingspan: this.wingspan }; }
}

abstract class Waterfowl extends Bird {
  swimSpeed: number;
  constructor(name: string, age: number, weight: number, swimSpeed: number) { super(name, age, weight); this.swimSpeed = swimSpeed; }
  toJSON(): any { return { ...super.toJSON(), swimSpeed: this.swimSpeed }; }
}

class Eagle extends FlyingBird {
  preyType: string;
  constructor(data: { name: string; age: number; weight: number; wingspan: number; preyType: string }) { super(data.name, data.age, data.weight, data.wingspan); this.preyType = data.preyType; }
  getType(): string { return 'eagle'; }
  toJSON(): any { return { ...super.toJSON(), preyType: this.preyType }; }
}
Bird.registerType('eagle', Eagle as any);

class Parrot extends FlyingBird {
  canTalk: boolean;
  constructor(data: { name: string; age: number; weight: number; wingspan: number; canTalk: boolean }) { super(data.name, data.age, data.weight, data.wingspan); this.canTalk = data.canTalk; }
  getType(): string { return 'parrot'; }
  toJSON(): any { return { ...super.toJSON(), canTalk: this.canTalk }; }
}
Bird.registerType('parrot', Parrot as any);

class Penguin extends Waterfowl {
  canDive: boolean;
  constructor(data: { name: string; age: number; weight: number; swimSpeed: number; canDive: boolean }) { super(data.name, data.age, data.weight, data.swimSpeed); this.canDive = data.canDive; }
  getType(): string { return 'penguin'; }
  toJSON(): any { return { ...super.toJSON(), canDive: this.canDive }; }
}
Bird.registerType('penguin', Penguin as any);

class Duck extends Waterfowl {
  beakColor: string;
  constructor(data: { name: string; age: number; weight: number; swimSpeed: number; beakColor: string }) { super(data.name, data.age, data.weight, data.swimSpeed); this.beakColor = data.beakColor; }
  getType(): string { return 'duck'; }
  toJSON(): any { return { ...super.toJSON(), beakColor: this.beakColor }; }
}
Bird.registerType('duck', Duck as any);

(window as any).Bird = Bird;
(window as any).FlyingBird = FlyingBird;
(window as any).Waterfowl = Waterfowl;

// PLUGIN TYPE REGISTRY

interface PluginFieldDef { key: string; label: string; type: 'text' | 'number' | 'checkbox'; step?: string; min?: string; required?: boolean; }
interface PluginTypeInfo { type: string; label: string; parentClass: string; fields: PluginFieldDef[]; }

class PluginTypeRegistry {
  private static instance: PluginTypeRegistry;
  private types: Map<string, PluginTypeInfo> = new Map();
  // Observer: notify when types change
  events: EventEmitter = new EventEmitter();

  static getInstance(): PluginTypeRegistry { if (!PluginTypeRegistry.instance) PluginTypeRegistry.instance = new PluginTypeRegistry(); return PluginTypeRegistry.instance; }
  register(info: PluginTypeInfo): void { this.types.set(info.type, info); this.events.emit('changed'); }
  unregister(type: string): void { this.types.delete(type); this.events.emit('changed'); }
  getAll(): PluginTypeInfo[] { return Array.from(this.types.values()); }
  getFields(type: string): PluginFieldDef[] { const i = this.types.get(type); return i ? i.fields : []; }
  getLabel(type: string): string { const i = this.types.get(type); return i ? i.label : type; }
  has(type: string): boolean { return this.types.has(type); }
}
(window as any).PluginTypeRegistry = PluginTypeRegistry;

const typeReg = PluginTypeRegistry.getInstance();
typeReg.register({ type: 'eagle', label: 'Орёл', parentClass: 'FlyingBird', fields: [
  { key: 'wingspan', label: 'Размах крыльев (м)', type: 'number', step: '0.1', min: '0.1', required: true },
  { key: 'preyType', label: 'Тип добычи', type: 'text', required: true }
]});
typeReg.register({ type: 'parrot', label: 'Попугай', parentClass: 'FlyingBird', fields: [
  { key: 'wingspan', label: 'Размах крыльев (м)', type: 'number', step: '0.1', min: '0.1', required: true },
  { key: 'canTalk', label: 'Умеет говорить', type: 'checkbox' }
]});
typeReg.register({ type: 'penguin', label: 'Пингвин', parentClass: 'Waterfowl', fields: [
  { key: 'swimSpeed', label: 'Скорость плавания (км/ч)', type: 'number', step: '0.1', min: '0.1', required: true },
  { key: 'canDive', label: 'Умеет нырять', type: 'checkbox' }
]});
typeReg.register({ type: 'duck', label: 'Утка', parentClass: 'Waterfowl', fields: [
  { key: 'swimSpeed', label: 'Скорость плавания (км/ч)', type: 'number', step: '0.1', min: '0.1', required: true },
  { key: 'beakColor', label: 'Цвет клюва', type: 'text', required: true }
]});

// COMMAND PATTERN — Undo/Redo
// Encapsulates bird CRUD operations as command objects, enabling undo/redo.
// Appropriate because users need to revert accidental deletions/edits without reloading.

interface ICommand {
  execute(): void;
  undo(): void;
  description: string;
}

class CommandManager {
  private undoStack: ICommand[] = [];
  private redoStack: ICommand[] = [];
  events: EventEmitter = new EventEmitter(); // Observer: notify UI when stack changes

  execute(cmd: ICommand): void {
    cmd.execute();
    this.undoStack.push(cmd);
    this.redoStack = []; // Clear redo on new action
    this.events.emit('changed');
  }

  undo(): boolean {
    const cmd = this.undoStack.pop();
    if (!cmd) return false;
    cmd.undo();
    this.redoStack.push(cmd);
    this.events.emit('changed');
    return true;
  }

  redo(): boolean {
    const cmd = this.redoStack.pop();
    if (!cmd) return false;
    cmd.execute();
    this.undoStack.push(cmd);
    this.events.emit('changed');
    return true;
  }

  getUndoDescription(): string { return this.undoStack.length > 0 ? this.undoStack[this.undoStack.length - 1].description : ''; }
  getRedoDescription(): string { return this.redoStack.length > 0 ? this.redoStack[this.redoStack.length - 1].description : ''; }
  canUndo(): boolean { return this.undoStack.length > 0; }
  canRedo(): boolean { return this.redoStack.length > 0; }
  clear(): void { this.undoStack = []; this.redoStack = []; this.events.emit('changed'); }
}

class AddBirdCommand implements ICommand {
  description: string;
  constructor(private birds: Bird[], private bird: Bird) { this.description = `Добавить "${bird.name}"`; }
  execute(): void { this.birds.push(this.bird); }
  undo(): void { const idx = this.birds.indexOf(this.bird); if (idx >= 0) this.birds.splice(idx, 1); }
}

class DeleteBirdCommand implements ICommand {
  description: string;
  private deletedBird: Bird;
  private deletedIndex: number;
  constructor(private birds: Bird[], index: number) {
    this.deletedBird = birds[index];
    this.deletedIndex = index;
    this.description = `Удалить "${this.deletedBird.name}"`;
  }
  execute(): void { this.birds.splice(this.deletedIndex, 1); }
  undo(): void { this.birds.splice(this.deletedIndex, 0, this.deletedBird); }
}

class EditBirdCommand implements ICommand {
  description: string;
  private oldData: any;
  private newData: any;
  private bird: Bird;
  constructor(bird: Bird, newData: any) {
    this.bird = bird;
    this.oldData = bird.toJSON();
    this.newData = newData;
    this.description = `Изменить "${bird.name}"`;
  }
  execute(): void { Object.assign(this.bird, this.newData); }
  undo(): void {
    // Re-create from old JSON data
    const restored = Bird.fromJSON(this.oldData);
    Object.keys(this.oldData).forEach(k => { if (k !== 'type') (this.bird as any)[k] = (restored as any)[k]; });
  }
}

// ========== ADAPTER PATTERN — Interface for external importers ==========
// The IBirdImporter interface defines how external data sources provide birds.
// Adapter implementations wrap incompatible formats (CSV, XML) into Bird objects.
// Appropriate because external data formats have different structures that must
// be mapped to our Bird hierarchy without modifying existing code.

interface IBirdImporter {
  readonly sourceName: string;
  importData(raw: string): any[]; // Returns array of Bird-compatible JSON objects
}

// Adaptee: A simple CSV parser (incompatible interface)
class CsvParser {
  parse(csv: string): { [key: string]: string }[] {
    const lines = csv.trim().split('\n');
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map(h => h.trim());
    const rows: { [key: string]: string }[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const row: { [key: string]: string } = {};
      headers.forEach((h, idx) => { row[h] = values[idx] || ''; });
      rows.push(row);
    }
    return rows;
  }
}

// Adapter: Wraps CsvParser to implement IBirdImporter
// Maps CSV column names to Bird field names
class CsvBirdAdapter implements IBirdImporter {
  readonly sourceName = 'CSV Importer';
  private parser: CsvParser = new CsvParser();

  importData(csv: string): any[] {
    const rows = this.parser.parse(csv);
    return rows.map(row => this.mapRow(row));
  }

  // Adapt CSV column names to Bird field names
  private mapRow(row: { [key: string]: string }): any {
    const result: any = {};
    const fieldMap: { [csv: string]: string } = {
      'type': 'type', 'bird_type': 'type', 'kind': 'type',
      'name': 'name', 'title': 'name', 'bird_name': 'name',
      'age': 'age', 'years': 'age', 'bird_age': 'age',
      'weight': 'weight', 'kg': 'weight', 'mass': 'weight',
      'wingspan': 'wingspan', 'wing_span': 'wingspan',
      'swimSpeed': 'swimSpeed', 'swim_speed': 'swimSpeed'
    };

    for (const key in row) {
      const mappedKey = fieldMap[key] || key;
      const val = row[key];
      // Type coercion
      if (val === 'true') result[mappedKey] = true;
      else if (val === 'false') result[mappedKey] = false;
      else if (/^\d+$/.test(val)) result[mappedKey] = parseInt(val, 10);
      else if (/^\d+\.\d+$/.test(val)) result[mappedKey] = parseFloat(val);
      else result[mappedKey] = val;
    }
    return result;
  }
}

// Expose adapter for plugins
(window as any).BirdImporter = { IBirdImporter: null, CsvBirdAdapter };

// ========== PLUGIN MANAGER ==========

// Embedded manifest (avoids CORS issues with file:// protocol)
const EMBEDDED_MANIFEST = {
  plugins: [
    'plugins/hummingbird.js',
    'plugins/ostrich.js',
    'plugins/xslt-processor.js',
    'plugins/field-filter.js',
    'plugins/data-audit.js',
    'plugins/csv-adapter-importer.js'
  ]
};

interface LoadedPlugin { name: string; path: string; timestamp: number; types: string[]; }

class PluginManager {
  private loadedPlugins: Map<string, LoadedPlugin> = new Map();
  private loadedUrls: Set<string> = new Set(); // Track loaded plugin URLs to prevent duplicates
  events: EventEmitter = new EventEmitter(); // Observer: notify when plugins change

  async loadPluginFromUrl(url: string): Promise<boolean> {
    // Check if already loaded
    if (this.loadedUrls.has(url)) {
      console.log(`Plugin "${url}" already loaded, skipping`);
      return true;
    }

    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const content = await resp.text();
      const parsed = parsePluginSignature(content);
      if (!parsed) throw new Error('No signature header');
      const valid = await verifySignature(parsed.code, parsed.timestamp, parsed.signature);
      if (!valid) throw new Error(`Signature failed for "${parsed.name}"`);
      const typesBefore = new Set(Bird.registry.keys());
      const blob = new Blob([parsed.code], { type: 'application/javascript' });
      const blobUrl = URL.createObjectURL(blob);
      await new Promise<void>((resolve, reject) => {
        const s = document.createElement('script');
        s.onload = () => { URL.revokeObjectURL(blobUrl); resolve(); };
        s.onerror = () => { URL.revokeObjectURL(blobUrl); reject(new Error('Script failed')); };
        s.src = blobUrl; document.head.appendChild(s);
      });
      const typesAfter = new Set(Bird.registry.keys());
      const newTypes: string[] = []; typesAfter.forEach(t => { if (!typesBefore.has(t)) newTypes.push(t); });
      this.loadedPlugins.set(parsed.name, { name: parsed.name, path: url, timestamp: parsed.timestamp, types: newTypes });
      this.loadedUrls.add(url); // Mark as loaded
      this.events.emit('changed');
      return true;
    } catch (e) { console.error('Plugin load error:', e); alert('Ошибка загрузки: ' + (e as Error).message); return false; }
  }

  async loadPluginFromFile(file: File): Promise<boolean> {
    // Check if already loaded by name
    if (this.loadedPlugins.has(file.name)) {
      console.log(`Plugin "${file.name}" already loaded, skipping`);
      alert(`Плагин "${file.name}" уже загружен`);
      return true;
    }

    const content = await new Promise<string>((resolve, reject) => {
      const r = new FileReader(); r.onload = () => resolve(r.result as string); r.onerror = reject; r.readAsText(file);
    });
    const parsed = parsePluginSignature(content);
    if (!parsed) { alert('Нет подписи'); return false; }
    const valid = await verifySignature(parsed.code, parsed.timestamp, parsed.signature);
    if (!valid) { alert('Подпись недействительна'); return false; }
    const typesBefore = new Set(Bird.registry.keys());
    const blob = new Blob([parsed.code], { type: 'application/javascript' });
    const blobUrl = URL.createObjectURL(blob);
    await new Promise<void>((resolve, reject) => {
      const s = document.createElement('script');
      s.onload = () => { URL.revokeObjectURL(blobUrl); resolve(); };
      s.onerror = () => { URL.revokeObjectURL(blobUrl); reject(new Error('Script failed')); };
      s.src = blobUrl; document.head.appendChild(s);
    });
    const typesAfter = new Set(Bird.registry.keys());
    const newTypes: string[] = []; typesAfter.forEach(t => { if (!typesBefore.has(t)) newTypes.push(t); });
    this.loadedPlugins.set(parsed.name || file.name, { name: parsed.name || file.name, path: file.name, timestamp: parsed.timestamp, types: newTypes });
    this.events.emit('changed');
    return true;
  }

  async loadFromManifest(url?: string): Promise<void> {
    try {
      let manifest;

      // Use embedded manifest if no URL provided or if fetch fails (CORS)
      if (!url) {
        manifest = EMBEDDED_MANIFEST;
      } else {
        try {
          const resp = await fetch(url);
          if (!resp.ok) {
            console.warn('Could not load plugin manifest, using embedded');
            manifest = EMBEDDED_MANIFEST;
          } else {
            manifest = await resp.json();
          }
        } catch (e) {
          console.warn('Manifest fetch failed (CORS?), using embedded:', e);
          manifest = EMBEDDED_MANIFEST;
        }
      }

      const plugins: string[] = manifest.plugins || [];
      for (const pluginPath of plugins) {
        await this.loadPluginFromUrl(pluginPath);
      }
    } catch (e) { console.warn('Manifest error:', e); }
  }

  getLoadedPlugins(): LoadedPlugin[] { return Array.from(this.loadedPlugins.values()); }
}

// ========== PROCESSING PLUGIN SYSTEM ==========

interface PluginSetting { key: string; label: string; type: 'text' | 'number' | 'select' | 'checkbox'; defaultValue: any; options?: string[]; }
interface ProcessingPlugin {
  name: string; description: string;
  preSave?(data: any[]): any[];
  postLoad?(data: any[]): any[];
  getSettings?(): PluginSetting[];
  applySettings?(settings: Record<string, any>): void;
  getCurrentSettings?(): Record<string, any>;
}

class ProcessingPluginRegistry {
  private static instance: ProcessingPluginRegistry;
  private plugins: ProcessingPlugin[] = [];
  events: EventEmitter = new EventEmitter(); // Observer

  static getInstance(): ProcessingPluginRegistry {
    if (!ProcessingPluginRegistry.instance) ProcessingPluginRegistry.instance = new ProcessingPluginRegistry();
    return ProcessingPluginRegistry.instance;
  }
  register(plugin: ProcessingPlugin): void { this.plugins.push(plugin); this.events.emit('changed'); }
  getAll(): ProcessingPlugin[] { return [...this.plugins]; }
  runPreSave(data: any[]): any[] { let r = data; for (const p of this.plugins) { if (p.preSave) try { r = p.preSave(r); } catch (e) { console.error('preSave error:', p.name, e); } } return r; }
  runPostLoad(data: any[]): any[] { let r = data; for (const p of this.plugins) { if (p.postLoad) try { r = p.postLoad(r); } catch (e) { console.error('postLoad error:', p.name, e); } } return r; }
  getAllSettings(): { plugin: string; settings: PluginSetting[] }[] { return this.plugins.filter(p => p.getSettings).map(p => ({ plugin: p.name, settings: p.getSettings!() })); }
}
(window as any).ProcessingPluginRegistry = ProcessingPluginRegistry;

// JSON <-> XML utilities
function jsonToXml(data: any[], rootName: string = 'birds'): string {
  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<${rootName}>\n`;
  for (const item of data) {
    xml += '  <bird>\n';
    for (const key in item) { xml += `    <${key}>${escapeXml(String(item[key]))}</${key}>\n`; }
    xml += '  </bird>\n';
  }
  return xml + `</${rootName}>`;
}

function xmlToJson(xml: string): any[] {
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  const err = doc.querySelector('parsererror'); if (err) throw new Error('XML parse error');
  const birds: any[] = [];
  doc.querySelectorAll('bird').forEach(bn => {
    const obj: any = {};
    for (let i = 0; i < bn.children.length; i++) {
      const c = bn.children[i]; const k = c.tagName; const v = c.textContent || '';
      if (v === 'true') obj[k] = true; else if (v === 'false') obj[k] = false;
      else if (/^\d+$/.test(v)) obj[k] = parseInt(v, 10);
      else if (/^\d+\.\d+$/.test(v)) obj[k] = parseFloat(v);
      else obj[k] = v;
    }
    birds.push(obj);
  });
  return birds;
}

function escapeXml(s: string): string { return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function applyXslt(xmlStr: string, xsltStr: string): string {
  const p = new DOMParser();
  const xd = p.parseFromString(xmlStr, 'text/xml');
  const sd = p.parseFromString(xsltStr, 'text/xml');
  const proc = new XSLTProcessor(); proc.importStylesheet(sd);
  return new XMLSerializer().serializeToString(proc.transformToDocument(xd));
}
(window as any).BirdUtils = { jsonToXml, xmlToJson, applyXslt };

// ========== UI INITIALIZATION ==========

document.addEventListener('DOMContentLoaded', () => {
  let birds: Bird[] = [];
  const pluginManager = new PluginManager();
  const cmdManager = new CommandManager();

  // DOM refs
  const birdList = document.getElementById('birdList') as HTMLSelectElement;
  const birdDetails = document.getElementById('birdDetails') as HTMLDivElement;
  const btnAdd = document.getElementById('btnAdd') as HTMLButtonElement;
  const btnDelete = document.getElementById('btnDelete') as HTMLButtonElement;
  const btnSaveJson = document.getElementById('btnSaveJson') as HTMLButtonElement;
  const btnLoadJson = document.getElementById('btnLoadJson') as HTMLButtonElement;
  const fileInput = document.getElementById('fileInput') as HTMLInputElement;
  const classHierarchyDiv = document.getElementById('classHierarchy') as HTMLDivElement;
  const pluginListDiv = document.getElementById('pluginList') as HTMLDivElement;
  const btnLoadPluginFile = document.getElementById('btnLoadPluginFile') as HTMLButtonElement;
  const pluginFileInput = document.getElementById('pluginFileInput') as HTMLInputElement;
  const statusMsg = document.getElementById('statusMsg') as HTMLDivElement;
  const processingPluginsDiv = document.getElementById('processingPlugins') as HTMLDivElement;
  const settingsPanel = document.getElementById('settingsPanel') as HTMLDivElement;
  const btnToggleSettings = document.getElementById('btnToggleSettings') as HTMLButtonElement;

  // Undo/Redo buttons
  const btnUndo = document.getElementById('btnUndo') as HTMLButtonElement;
  const btnRedo = document.getElementById('btnRedo') as HTMLButtonElement;
  const undoRedoLabel = document.getElementById('undoRedoLabel') as HTMLSpanElement;

  // CSV Import
  const btnImportCsv = document.getElementById('btnImportCsv') as HTMLButtonElement;
  const csvImportSection = document.getElementById('csvImportSection') as HTMLDivElement;
  const csvTextArea = document.getElementById('csvTextArea') as HTMLTextAreaElement;
  const btnDoCsvImport = document.getElementById('btnDoCsvImport') as HTMLButtonElement;
  const btnCancelCsvImport = document.getElementById('btnCancelCsvImport') as HTMLButtonElement;

  // Modal
  const modalOverlay = document.getElementById('addModalOverlay') as HTMLDivElement;
  const birdTypeSelect = document.getElementById('birdTypeSelect') as HTMLSelectElement;
  const typeSpecificFields = document.getElementById('typeSpecificFields') as HTMLDivElement;
  const newName = document.getElementById('newName') as HTMLInputElement;
  const newAge = document.getElementById('newAge') as HTMLInputElement;
  const newWeight = document.getElementById('newWeight') as HTMLInputElement;
  const btnModalAdd = document.getElementById('btnModalAdd') as HTMLButtonElement;
  const btnModalCancel = document.getElementById('btnModalCancel') as HTMLButtonElement;

  // --- Observer: bind events to UI refresh ---
  pluginManager.events.on('changed', refreshAll);
  PluginTypeRegistry.getInstance().events.on('changed', refreshAll);
  ProcessingPluginRegistry.getInstance().events.on('changed', () => { renderProcessingPlugins(); renderSettingsPanel(); });
  cmdManager.events.on('changed', updateUndoRedoButtons);

  function refreshAll(): void {
    renderHierarchy(); renderPluginList(); populateTypeDropdown(); renderProcessingPlugins();
  }

  // --- Populate type dropdown ---
  function populateTypeDropdown(): void {
    birdTypeSelect.innerHTML = '<option value="">-- Выберите тип --</option>';
    for (const info of PluginTypeRegistry.getInstance().getAll()) {
      const opt = document.createElement('option'); opt.value = info.type; opt.textContent = info.label;
      birdTypeSelect.appendChild(opt);
    }
  }

  // --- Hierarchy rendering ---
  function renderHierarchy(): void {
    const treg = PluginTypeRegistry.getInstance();
    const all = treg.getAll();
    const groups: { [p: string]: PluginTypeInfo[] } = {};
    for (const i of all) { if (!groups[i.parentClass]) groups[i.parentClass] = []; groups[i.parentClass].push(i); }
    let html = '<ul><li><strong>Bird</strong> (abstract)<ul>';
    for (const p of ['FlyingBird', 'Waterfowl']) {
      const ch = groups[p] || [];
      html += `<li><strong>${p}</strong> (abstract)<ul>`;
      for (const c of ch) { const ef = c.fields.filter(f => !['wingspan','swimSpeed'].includes(f.key)).map(f => f.key).join(', '); html += `<li>${c.label}${ef ? ' – +'+ef : ''}</li>`; }
      html += '</ul></li>';
    }
    for (const c of groups['Bird'] || []) { html += `<li>${c.label} (extends Bird)</li>`; }
    html += '</ul></li></ul>';
    classHierarchyDiv.innerHTML = html;
  }

  function renderPluginList(): void {
    const loaded = pluginManager.getLoadedPlugins();
    if (!loaded.length) { pluginListDiv.innerHTML = '<p><em>Нет загруженных плагинов</em></p>'; return; }
    let html = '<ul>';
    for (const p of loaded) { html += `<li><strong>${p.name}</strong> — типы: ${p.types.join(', ')||'нет'} (${new Date(p.timestamp).toLocaleDateString()})</li>`; }
    html += '</ul>'; pluginListDiv.innerHTML = html;
  }

  function renderProcessingPlugins(): void {
    const plugins = ProcessingPluginRegistry.getInstance().getAll();
    if (!plugins.length) { processingPluginsDiv.innerHTML = '<p><em>Нет processing-плагинов</em></p>'; return; }
    let html = '<ul>';
    for (const p of plugins) { html += `<li><strong>${p.name}</strong> — ${p.description} [preSave:${p.preSave?'✓':'✗'} postLoad:${p.postLoad?'✓':'✗'}]</li>`; }
    html += '</ul>'; processingPluginsDiv.innerHTML = html;
  }

  // --- Settings panel ---
  function renderSettingsPanel(): void {
    const all = ProcessingPluginRegistry.getInstance().getAllSettings();
    if (!all.length) { settingsPanel.innerHTML = '<p><em>Нет настраиваемых плагинов</em></p>'; return; }
    let html = '';
    for (const { plugin, settings } of all) {
      html += `<h4>${plugin}</h4>`;
      for (const s of settings) {
        const cur = getPluginSetting(plugin, s.key, s.defaultValue);
        html += `<div class="form-row"><label>${s.label}:</label>`;
        if (s.type === 'checkbox') { html += `<input type="checkbox" data-plugin="${plugin}" data-key="${s.key}" ${cur?'checked':''}>`; }
        else if (s.type === 'select' && s.options) { html += `<select data-plugin="${plugin}" data-key="${s.key}">`; for (const o of s.options!) html += `<option value="${o}" ${cur===o?'selected':''}>${o}</option>`; html += '</select>'; }
        else { html += `<input type="${s.type}" data-plugin="${plugin}" data-key="${s.key}" value="${escapeXml(String(cur))}">`; }
        html += '</div>';
      }
    }
    html += '<button id="btnApplySettings" class="primary">Применить настройки</button>';
    settingsPanel.innerHTML = html;
    document.getElementById('btnApplySettings')!.addEventListener('click', () => { applySettingsFromPanel(); showStatus('Настройки применены'); });
  }

  function getPluginSetting(pn: string, key: string, def: any): any {
    const p = ProcessingPluginRegistry.getInstance().getAll().find(x => x.name === pn);
    if (p && p.getCurrentSettings) { const cs = p.getCurrentSettings(); return cs[key] !== undefined ? cs[key] : def; }
    return def;
  }

  function applySettingsFromPanel(): void {
    const reg = ProcessingPluginRegistry.getInstance();
    const byPlugin: Map<string, Record<string,any>> = new Map();
    settingsPanel.querySelectorAll('input, select').forEach(el => {
      const pn = el.getAttribute('data-plugin')!; const k = el.getAttribute('data-key')!;
      if (!byPlugin.has(pn)) byPlugin.set(pn, {});
      const s = byPlugin.get(pn)!;
      if (el instanceof HTMLInputElement && el.type === 'checkbox') s[k] = el.checked;
      else if (el instanceof HTMLInputElement && el.type === 'number') s[k] = parseFloat(el.value);
      else s[k] = (el as HTMLInputElement).value;
    });
    byPlugin.forEach((settings, pn) => { const p = reg.getAll().find(x => x.name === pn); if (p && p.applySettings) p.applySettings(settings); });
  }

  // --- Bird list ---
  function renderList(): void {
    birdList.innerHTML = '';
    birds.forEach((b, i) => {
      const o = document.createElement('option'); o.value = i.toString(); o.textContent = `${b.name} (${PluginTypeRegistry.getInstance().getLabel(b.getType())})`;
      birdList.appendChild(o);
    });
    if (!birds.length) { const o = document.createElement('option'); o.disabled = true; o.selected = true; o.textContent = 'Нет птиц'; birdList.appendChild(o); }
    showSelectedBirdDetails();
  }

  function showSelectedBirdDetails(): void {
    const idx = birdList.value;
    if (idx === '' || !birds.length) { birdDetails.innerHTML = '<p>Выберите птицу для просмотра и редактирования</p>'; return; }
    const bird = birds[parseInt(idx)];
    const json = bird.toJSON();
    let html = '<form id="editForm">';
    for (const k in json) {
      if (k === 'type') continue;
      const v = json[k];
      html += `<label>${k}:</label>`;
      if (typeof v === 'boolean') html += `<input type="checkbox" name="${k}" ${v?'checked':''}>`;
      else html += `<input type="text" name="${k}" value="${v}">`;
      html += '<br>';
    }
    html += '<button type="button" id="btnUpdate">Сохранить изменения</button></form>';
    birdDetails.innerHTML = html;
    document.getElementById('btnUpdate')!.addEventListener('click', () => updateBird(parseInt(idx)));
  }

  function updateBird(index: number): void {
    const bird = birds[index];
    const form = document.getElementById('editForm') as HTMLFormElement;
    const newData: any = {};
    form.querySelectorAll('input').forEach(input => {
      const name = input.getAttribute('name')!;
      if (input.type === 'checkbox') newData[name] = (input as HTMLInputElement).checked;
      else { const v = (input as HTMLInputElement).value; if (typeof (bird as any)[name] === 'number') { newData[name] = parseFloat(v); if (isNaN(newData[name])) { alert(`Число для ${name}`); throw new Error('NaN'); } } else newData[name] = v; }
    });
    const cmd = new EditBirdCommand(bird, newData);
    cmdManager.execute(cmd);
    renderList();
    showStatus('Птица обновлена');
  }

  // --- Command-based CRUD ---
  function deleteBird(): void {
    const idx = birdList.value;
    if (idx === '' || !birds.length) { alert('Нет выбранной птицы'); return; }
    const cmd = new DeleteBirdCommand(birds, parseInt(idx));
    cmdManager.execute(cmd);
    renderList();
    showStatus(cmd.description);
  }

  function addBirdFromModal(): void {
    const type = birdTypeSelect.value; if (!type) { alert('Выберите тип'); return; }
    const name = newName.value.trim(); if (!name) { alert('Имя не может быть пустым'); return; }
    const age = parseInt(newAge.value); if (isNaN(age) || age < 0) { alert('Возраст >= 0'); return; }
    const weight = parseFloat(newWeight.value); if (isNaN(weight) || weight <= 0) { alert('Вес > 0'); return; }
    const sd: any = {};
    typeSpecificFields.querySelectorAll('input').forEach(input => {
      const key = input.id.replace('new_', '');
      if (input.type === 'checkbox') sd[key] = (input as HTMLInputElement).checked;
      else if (input.type === 'number') { const v = parseFloat((input as HTMLInputElement).value); if (isNaN(v)||v<0) { alert(`Поле "${input.labels?.[0]?.textContent||key}" число`); throw new Error('NaN'); } sd[key] = v; }
      else { const v = (input as HTMLInputElement).value.trim(); if (!v) { alert(`Поле "${input.labels?.[0]?.textContent||key}" обязательно`); throw new Error('Empty'); } sd[key] = v; }
    });
    try {
      const newBird = Bird.fromJSON({ type, name, age, weight, ...sd });
      const cmd = new AddBirdCommand(birds, newBird);
      cmdManager.execute(cmd);
      renderList(); closeAddModal();
      showStatus(`Птица "${name}" добавлена`);
    } catch (e) { alert('Ошибка создания: ' + (e as Error).message); }
  }

  // --- Undo/Redo UI ---
  function updateUndoRedoButtons(): void {
    btnUndo.disabled = !cmdManager.canUndo();
    btnRedo.disabled = !cmdManager.canRedo();
    undoRedoLabel.textContent = cmdManager.canUndo()
      ? `Отменить: ${cmdManager.getUndoDescription()}`
      : 'История пуста';
    btnUndo.title = cmdManager.getUndoDescription();
    btnRedo.title = cmdManager.getRedoDescription();
  }

  // --- Save/Load ---
  function saveToJson(): void {
    let arr = birds.map(b => b.toJSON());
    arr = ProcessingPluginRegistry.getInstance().runPreSave(arr);
    const blob = new Blob([JSON.stringify(arr, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'birds.json'; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
    showStatus(`Сохранено ${arr.length} птиц`);
  }

  function loadFromJson(file: File): void {
    const r = new FileReader();
    r.onload = e => {
      try {
        let arr = JSON.parse(e.target!.result as string);
        if (!Array.isArray(arr)) throw new Error('Not array');
        arr = ProcessingPluginRegistry.getInstance().runPostLoad(arr);
        birds = arr.map((item: any) => Bird.fromJSON(item));
        cmdManager.clear();
        renderList();
        showStatus(`Загружено ${birds.length} птиц`);
      } catch (err) { alert('Ошибка JSON: ' + (err as Error).message); }
    };
    r.readAsText(file);
  }

  // --- CSV Import (via Adapter) ---
  const csvAdapter = new CsvBirdAdapter();
  btnImportCsv.addEventListener('click', () => { csvImportSection.style.display = 'block'; csvTextArea.value = ''; });
  btnCancelCsvImport.addEventListener('click', () => { csvImportSection.style.display = 'none'; });
  btnDoCsvImport.addEventListener('click', () => {
    try {
      const imported = csvAdapter.importData(csvTextArea.value);
      if (imported.length === 0) { alert('Нет данных для импорта'); return; }
      const newBirds: Bird[] = [];
      for (const item of imported) {
        if (!item.type) { alert('Каждая строка CSV должна содержать поле type/bird_type'); return; }
        try { newBirds.push(Bird.fromJSON(item)); }
        catch (e) { alert(`Ошибка импорта строки: ${(e as Error).message}`); return; }
      }
      // Execute as commands
      for (const bird of newBirds) {
        cmdManager.execute(new AddBirdCommand(birds, bird));
      }
      csvImportSection.style.display = 'none';
      renderList();
      showStatus(`Импортировано ${newBirds.length} птиц из CSV (через CsvBirdAdapter)`);
    } catch (e) { alert('Ошибка CSV: ' + (e as Error).message); }
  });

  // --- Status ---
  function showStatus(msg: string): void { statusMsg.textContent = msg; setTimeout(() => { if (statusMsg.textContent === msg) statusMsg.textContent = ''; }, 4000); }

  // --- Modal ---
  function renderSpecificFields(): void {
    typeSpecificFields.innerHTML = '';
    const type = birdTypeSelect.value; if (!type) return;
    for (const f of PluginTypeRegistry.getInstance().getFields(type)) {
      const row = document.createElement('div'); row.className = 'form-row';
      const lbl = document.createElement('label'); lbl.textContent = f.label + ':';
      let inp: HTMLInputElement;
      if (f.type === 'checkbox') { inp = document.createElement('input'); inp.type = 'checkbox'; inp.id = 'new_'+f.key; }
      else { inp = document.createElement('input'); inp.type = f.type==='number'?'number':'text'; inp.id = 'new_'+f.key; inp.placeholder = f.label; if (f.step) inp.step = f.step; if (f.min) inp.min = f.min; }
      row.appendChild(lbl); row.appendChild(inp);
      typeSpecificFields.appendChild(row);
    }
  }

  function clearModal(): void { newName.value=''; newAge.value='1'; newWeight.value='1.0'; birdTypeSelect.value=''; typeSpecificFields.innerHTML=''; }
  function openAddModal(): void { clearModal(); modalOverlay.style.display = 'flex'; }
  function closeAddModal(): void { modalOverlay.style.display = 'none'; }

  // --- Event bindings ---
  birdTypeSelect.addEventListener('change', renderSpecificFields);
  btnModalAdd.addEventListener('click', addBirdFromModal);
  btnModalCancel.addEventListener('click', closeAddModal);
  modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeAddModal(); });
  btnAdd.addEventListener('click', openAddModal);
  birdList.addEventListener('change', showSelectedBirdDetails);
  btnDelete.addEventListener('click', deleteBird);
  btnSaveJson.addEventListener('click', saveToJson);
  btnLoadJson.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', e => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) loadFromJson(f); });
  btnLoadPluginFile.addEventListener('click', () => pluginFileInput.click());
  pluginFileInput.addEventListener('change', async e => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) { const ok = await pluginManager.loadPluginFromFile(f); if (ok) showStatus(`Плагин "${f.name}" загружен`); } });
  btnUndo.addEventListener('click', () => { if (cmdManager.undo()) { renderList(); showStatus('Отмена: ' + cmdManager.getRedoDescription()); } });
  btnRedo.addEventListener('click', () => { if (cmdManager.redo()) { renderList(); showStatus('Повтор: ' + cmdManager.getUndoDescription()); } });

  // Settings toggle
  let settingsVisible = false;
  btnToggleSettings.addEventListener('click', () => { settingsVisible = !settingsVisible; settingsPanel.style.display = settingsVisible ? 'block' : 'none'; btnToggleSettings.textContent = settingsVisible ? 'Скрыть настройки' : 'Настройки обработки'; if (settingsVisible) renderSettingsPanel(); });

  // --- Init ---
  populateTypeDropdown(); renderHierarchy(); renderPluginList(); renderProcessingPlugins(); updateUndoRedoButtons(); renderList();
});

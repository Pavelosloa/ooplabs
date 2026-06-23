// Lab 4: Plugin-based bird hierarchy with signature verification
// Extends Lab 3 with dynamic plugin loading and HMAC-SHA256 signing

// SIGNATURE VERIFICATION

const SECRET_KEY = 'ksenia-dmitrievna-❤️';

// Convert hex string to Uint8Array
function hexToBytes(hex: string): ArrayBuffer {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes.buffer as ArrayBuffer;
}

// Verify plugin HMAC-SHA256 signature using Web Crypto API
async function verifySignature(
  code: string,
  timestamp: number,
  signature: string
): Promise<boolean> {
  try {
    const encoder = new TextEncoder();
    const keyData = encoder.encode(SECRET_KEY);
    const data = encoder.encode(code + timestamp.toString());

    // Check if plugin is expired (older than 365 days)
    const now = Date.now();
    const age = now - timestamp;
    if (age > 365 * 24 * 60 * 60 * 1000) {
      console.warn('Plugin timestamp is too old');
      return false;
    }
    if (timestamp > now + 24 * 60 * 60 * 1000) {
      console.warn('Plugin timestamp is in the future');
      return false;
    }

    const key = await crypto.subtle.importKey(
      'raw',
      keyData,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    return crypto.subtle.verify('HMAC', key, hexToBytes(signature), data);
  } catch (e) {
    console.error('Signature verification error:', e);
    return false;
  }
}

// Parse signature header from plugin file content
function parsePluginSignature(
  content: string
): { code: string; signature: string; timestamp: number; name: string } | null {
  const headerMatch = content.match(
    /\/\*\s*SIGNATURE:\s*({[\s\S]*?})\s*\*\//
  );
  if (!headerMatch) return null;

  try {
    const meta = JSON.parse(headerMatch[1]);
    const headerEnd = content.indexOf('*/', headerMatch.index!) + 2;
    const code = content.substring(headerEnd).trim();
    return {
      code,
      signature: meta.hash,
      timestamp: meta.timestamp,
      name: meta.name || 'unknown'
    };
  } catch {
    return null;
  }
}

// ========== BIRD CLASS HIERARCHY ==========

abstract class Bird {
  static registry: Map<string, new (...args: any[]) => Bird> = new Map();

  name: string;
  age: number;
  weight: number;

  constructor(name: string, age: number, weight: number) {
    this.name = name;
    this.age = age;
    this.weight = weight;
  }

  abstract getType(): string;

  toJSON(): any {
    return {
      type: this.getType(),
      name: this.name,
      age: this.age,
      weight: this.weight
    };
  }

  static fromJSON(data: any): Bird {
    const ctor = Bird.registry.get(data.type);
    if (!ctor) throw new Error(`Unknown bird type: ${data.type}`);
    return new (ctor as any)(data);
  }

  static registerType(type: string, ctor: new (...args: any[]) => Bird): void {
    Bird.registry.set(type, ctor);
  }
}

abstract class FlyingBird extends Bird {
  wingspan: number;

  constructor(name: string, age: number, weight: number, wingspan: number) {
    super(name, age, weight);
    this.wingspan = wingspan;
  }

  toJSON(): any {
    return { ...super.toJSON(), wingspan: this.wingspan };
  }
}

abstract class Waterfowl extends Bird {
  swimSpeed: number;

  constructor(name: string, age: number, weight: number, swimSpeed: number) {
    super(name, age, weight);
    this.swimSpeed = swimSpeed;
  }

  toJSON(): any {
    return { ...super.toJSON(), swimSpeed: this.swimSpeed };
  }
}

class Eagle extends FlyingBird {
  preyType: string;

  constructor(data: {
    name: string;
    age: number;
    weight: number;
    wingspan: number;
    preyType: string;
  }) {
    super(data.name, data.age, data.weight, data.wingspan);
    this.preyType = data.preyType;
  }

  getType(): string {
    return 'eagle';
  }

  toJSON(): any {
    return { ...super.toJSON(), preyType: this.preyType };
  }
}
Bird.registerType('eagle', Eagle as any);

class Parrot extends FlyingBird {
  canTalk: boolean;

  constructor(data: {
    name: string;
    age: number;
    weight: number;
    wingspan: number;
    canTalk: boolean;
  }) {
    super(data.name, data.age, data.weight, data.wingspan);
    this.canTalk = data.canTalk;
  }

  getType(): string {
    return 'parrot';
  }

  toJSON(): any {
    return { ...super.toJSON(), canTalk: this.canTalk };
  }
}
Bird.registerType('parrot', Parrot as any);

class Penguin extends Waterfowl {
  canDive: boolean;

  constructor(data: {
    name: string;
    age: number;
    weight: number;
    swimSpeed: number;
    canDive: boolean;
  }) {
    super(data.name, data.age, data.weight, data.swimSpeed);
    this.canDive = data.canDive;
  }

  getType(): string {
    return 'penguin';
  }

  toJSON(): any {
    return { ...super.toJSON(), canDive: this.canDive };
  }
}
Bird.registerType('penguin', Penguin as any);

class Duck extends Waterfowl {
  beakColor: string;

  constructor(data: {
    name: string;
    age: number;
    weight: number;
    swimSpeed: number;
    beakColor: string;
  }) {
    super(data.name, data.age, data.weight, data.swimSpeed);
    this.beakColor = data.beakColor;
  }

  getType(): string {
    return 'duck';
  }

  toJSON(): any {
    return { ...super.toJSON(), beakColor: this.beakColor };
  }
}
Bird.registerType('duck', Duck as any);

// Expose base classes for plugin access
(window as any).Bird = Bird;
(window as any).FlyingBird = FlyingBird;
(window as any).Waterfowl = Waterfowl;

// ========== PLUGIN TYPE REGISTRY ==========

interface PluginFieldDef {
  key: string;
  label: string;
  type: 'text' | 'number' | 'checkbox';
  step?: string;
  min?: string;
  required?: boolean;
}

interface PluginTypeInfo {
  type: string;
  label: string;
  parentClass: string;
  fields: PluginFieldDef[];
}

class PluginTypeRegistry {
  private static instance: PluginTypeRegistry;
  private types: Map<string, PluginTypeInfo> = new Map();

  static getInstance(): PluginTypeRegistry {
    if (!PluginTypeRegistry.instance) {
      PluginTypeRegistry.instance = new PluginTypeRegistry();
    }
    return PluginTypeRegistry.instance;
  }

  register(info: PluginTypeInfo): void {
    this.types.set(info.type, info);
  }

  unregister(type: string): void {
    this.types.delete(type);
  }

  getAll(): PluginTypeInfo[] {
    return Array.from(this.types.values());
  }

  getFields(type: string): PluginFieldDef[] {
    const info = this.types.get(type);
    return info ? info.fields : [];
  }

  getLabel(type: string): string {
    const info = this.types.get(type);
    return info ? info.label : type;
  }

  has(type: string): boolean {
    return this.types.has(type);
  }
}

// Expose for plugins
(window as any).PluginTypeRegistry = PluginTypeRegistry;

// Register built-in types UI metadata
const typeReg = PluginTypeRegistry.getInstance();
typeReg.register({
  type: 'eagle',
  label: 'Орёл',
  parentClass: 'FlyingBird',
  fields: [
    { key: 'wingspan', label: 'Размах крыльев (м)', type: 'number', step: '0.1', min: '0.1', required: true },
    { key: 'preyType', label: 'Тип добычи', type: 'text', required: true }
  ]
});
typeReg.register({
  type: 'parrot',
  label: 'Попугай',
  parentClass: 'FlyingBird',
  fields: [
    { key: 'wingspan', label: 'Размах крыльев (м)', type: 'number', step: '0.1', min: '0.1', required: true },
    { key: 'canTalk', label: 'Умеет говорить', type: 'checkbox' }
  ]
});
typeReg.register({
  type: 'penguin',
  label: 'Пингвин',
  parentClass: 'Waterfowl',
  fields: [
    { key: 'swimSpeed', label: 'Скорость плавания (км/ч)', type: 'number', step: '0.1', min: '0.1', required: true },
    { key: 'canDive', label: 'Умеет нырять', type: 'checkbox' }
  ]
});
typeReg.register({
  type: 'duck',
  label: 'Утка',
  parentClass: 'Waterfowl',
  fields: [
    { key: 'swimSpeed', label: 'Скорость плавания (км/ч)', type: 'number', step: '0.1', min: '0.1', required: true },
    { key: 'beakColor', label: 'Цвет клюва', type: 'text', required: true }
  ]
});

// PLUGIN MANAGER

// Embedded manifest (avoids CORS issues with file:// protocol)
const EMBEDDED_MANIFEST = {
  plugins: [
    'plugins/hummingbird.js',
    'plugins/ostrich.js'
  ]
};

interface LoadedPlugin {
  name: string;
  path: string;
  timestamp: number;
  types: string[];
}

class PluginManager {
  private loadedPlugins: Map<string, LoadedPlugin> = new Map();
  private loadedUrls: Set<string> = new Set(); // Track loaded plugin URLs to prevent duplicates
  private onPluginsChanged: (() => void) | null = null;

  // Load plugin from a URL
  async loadPluginFromUrl(url: string): Promise<boolean> {
    // Check if already loaded
    if (this.loadedUrls.has(url)) {
      console.log(`Plugin "${url}" already loaded, skipping`);
      return true;
    }

    try {
      // Fetch plugin content
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch plugin: ${response.status}`);
      }
      const content = await response.text();

      // Parse and verify signature
      const parsed = parsePluginSignature(content);
      if (!parsed) {
        throw new Error('Plugin has no valid signature header');
      }

      const valid = await verifySignature(
        parsed.code,
        parsed.timestamp,
        parsed.signature
      );
      if (!valid) {
        throw new Error(
          `Plugin signature verification failed for "${parsed.name}"`
        );
      }

      // Record types before loading to detect new ones
      const typesBefore = new Set(Bird.registry.keys());

      // Execute plugin code via blob URL (safer than eval)
      const blob = new Blob([parsed.code], { type: 'application/javascript' });
      const blobUrl = URL.createObjectURL(blob);

      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.onload = () => {
          URL.revokeObjectURL(blobUrl);
          resolve();
        };
        script.onerror = () => {
          URL.revokeObjectURL(blobUrl);
          reject(new Error('Script execution failed'));
        };
        script.src = blobUrl;
        document.head.appendChild(script);
      });

      // Detect newly registered types
      const typesAfter = new Set(Bird.registry.keys());
      const newTypes: string[] = [];
      typesAfter.forEach(t => {
        if (!typesBefore.has(t)) newTypes.push(t);
      });

      const pluginName = parsed.name || url.split('/').pop() || 'unknown';
      this.loadedPlugins.set(pluginName, {
        name: pluginName,
        path: url,
        timestamp: parsed.timestamp,
        types: newTypes
      });
      this.loadedUrls.add(url); // Mark as loaded

      console.log(
        `Plugin "${pluginName}" loaded successfully. New types: ${newTypes.join(', ') || 'none'}`
      );
      if (this.onPluginsChanged) this.onPluginsChanged();
      return true;
    } catch (e) {
      console.error('Plugin load error:', (e as Error).message);
      alert('Ошибка загрузки плагина: ' + (e as Error).message);
      return false;
    }
  }

  // Load plugin from a File object (user-selected)
  async loadPluginFromFile(file: File): Promise<boolean> {
    // Check if already loaded by name
    if (this.loadedPlugins.has(file.name)) {
      console.log(`Plugin "${file.name}" already loaded, skipping`);
      alert(`Плагин "${file.name}" уже загружен`);
      return true;
    }

    const content = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('File read error'));
      reader.readAsText(file);
    });

    // For file loading, we create a temporary URL for script execution
    const parsed = parsePluginSignature(content);
    if (!parsed) {
      alert('Плагин не содержит корректной подписи');
      return false;
    }

    const valid = await verifySignature(
      parsed.code,
      parsed.timestamp,
      parsed.signature
    );
    if (!valid) {
      alert('Проверка подписи плагина не пройдена');
      return false;
    }

    const typesBefore = new Set(Bird.registry.keys());

    const blob = new Blob([parsed.code], { type: 'application/javascript' });
    const blobUrl = URL.createObjectURL(blob);

    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.onload = () => {
        URL.revokeObjectURL(blobUrl);
        resolve();
      };
      script.onerror = () => {
        URL.revokeObjectURL(blobUrl);
        reject(new Error('Script execution failed'));
      };
      script.src = blobUrl;
      document.head.appendChild(script);
    });

    const typesAfter = new Set(Bird.registry.keys());
    const newTypes: string[] = [];
    typesAfter.forEach(t => {
      if (!typesBefore.has(t)) newTypes.push(t);
    });

    const pluginName = parsed.name || file.name;
    this.loadedPlugins.set(pluginName, {
      name: pluginName,
      path: file.name,
      timestamp: parsed.timestamp,
      types: newTypes
    });

    console.log(
      `Plugin "${pluginName}" loaded from file. New types: ${newTypes.join(', ') || 'none'}`
    );
    if (this.onPluginsChanged) this.onPluginsChanged();
    return true;
  }

  // Load plugins from manifest file
  async loadFromManifest(manifestUrl?: string): Promise<void> {
    try {
      let manifest;

      // Use embedded manifest if no URL provided or if fetch fails (CORS)
      if (!manifestUrl) {
        manifest = EMBEDDED_MANIFEST;
      } else {
        try {
          const response = await fetch(manifestUrl);
          if (!response.ok) {
            console.warn('Could not load plugin manifest, using embedded');
            manifest = EMBEDDED_MANIFEST;
          } else {
            manifest = await response.json();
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
    } catch (e) {
      console.warn('Manifest load error:', e);
    }
  }

  getLoadedPlugins(): LoadedPlugin[] {
    return Array.from(this.loadedPlugins.values());
  }

  setOnPluginsChanged(callback: () => void): void {
    this.onPluginsChanged = callback;
  }
}

// ========== UI INITIALIZATION ==========

document.addEventListener('DOMContentLoaded', () => {
  // --- State ---
  let birds: Bird[] = [];
  const pluginManager = new PluginManager();

  // --- DOM elements ---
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

  // Modal elements
  const modalOverlay = document.getElementById('addModalOverlay') as HTMLDivElement;
  const birdTypeSelect = document.getElementById('birdTypeSelect') as HTMLSelectElement;
  const typeSpecificFields = document.getElementById('typeSpecificFields') as HTMLDivElement;
  const newName = document.getElementById('newName') as HTMLInputElement;
  const newAge = document.getElementById('newAge') as HTMLInputElement;
  const newWeight = document.getElementById('newWeight') as HTMLInputElement;
  const btnModalAdd = document.getElementById('btnModalAdd') as HTMLButtonElement;
  const btnModalCancel = document.getElementById('btnModalCancel') as HTMLButtonElement;

  // --- Plugin change callback ---
  pluginManager.setOnPluginsChanged(() => {
    renderHierarchy();
    renderPluginList();
    populateTypeDropdown();
  });

  // --- Render class hierarchy ---
  function populateTypeDropdown(): void {
    birdTypeSelect.innerHTML = '<option value="">-- Выберите тип --</option>';
    const typeReg = PluginTypeRegistry.getInstance();
    const allTypes = typeReg.getAll();
    for (const info of allTypes) {
      const opt = document.createElement('option');
      opt.value = info.type;
      opt.textContent = info.label;
      birdTypeSelect.appendChild(opt);
    }
  }

  function renderHierarchy(): void {
    const typeReg = PluginTypeRegistry.getInstance();
    const allTypes = typeReg.getAll();

    // Group by parent class
    const groups: { [parent: string]: PluginTypeInfo[] } = {};
    for (const info of allTypes) {
      if (!groups[info.parentClass]) groups[info.parentClass] = [];
      groups[info.parentClass].push(info);
    }

    // Get unique fields from parent classes
    const parentFields: { [key: string]: string } = {
      FlyingBird: '+wingspan',
      Waterfowl: '+swimSpeed'
    };

    let html = '<ul><li><strong>Bird</strong> (abstract)<ul>';

    for (const parent of ['FlyingBird', 'Waterfowl']) {
      const children = groups[parent] || [];
      html += `<li><strong>${parent}</strong> (abstract) – ${parentFields[parent] || ''}<ul>`;
      for (const child of children) {
        const extraFields = child.fields
          .filter(f => !['wingspan', 'swimSpeed'].includes(f.key))
          .map(f => f.key)
          .join(', ');
        html += `<li>${child.label}${extraFields ? ' – +' + extraFields : ''}</li>`;
      }
      html += '</ul></li>';
    }

    // Handle types that inherit directly from Bird (not FlyingBird/Waterfowl)
    const directChildren = groups['Bird'] || [];
    if (directChildren.length > 0) {
      for (const child of directChildren) {
        const extraFields = child.fields.map(f => f.key).join(', ');
        html += `<li>${child.label}${extraFields ? ' – +' + extraFields : ''} (extends Bird directly)</li>`;
      }
    }

    html += '</ul></li></ul>';
    classHierarchyDiv.innerHTML = html;
  }

  // --- Render plugin list ---
  function renderPluginList(): void {
    const loaded = pluginManager.getLoadedPlugins();
    if (loaded.length === 0) {
      pluginListDiv.innerHTML = '<p><em>Нет загруженных плагинов</em></p>';
      return;
    }
    let html = '<ul>';
    for (const p of loaded) {
      const date = new Date(p.timestamp).toLocaleDateString();
      html += `<li><strong>${p.name}</strong> — типы: ${p.types.join(', ') || 'нет'} (от ${date})</li>`;
    }
    html += '</ul>';
    pluginListDiv.innerHTML = html;
  }

  // --- Render bird list ---
  function renderList(): void {
    birdList.innerHTML = '';
    birds.forEach((bird, index) => {
      const option = document.createElement('option');
      option.value = index.toString();
      option.textContent = `${bird.name} (${PluginTypeRegistry.getInstance().getLabel(bird.getType())})`;
      birdList.appendChild(option);
    });
    if (birds.length === 0) {
      const option = document.createElement('option');
      option.disabled = true;
      option.selected = true;
      option.textContent = 'Нет птиц';
      birdList.appendChild(option);
    }
    showSelectedBirdDetails();
  }

  // --- Show/edit selected bird details ---
  function showSelectedBirdDetails(): void {
    const selectedIndex = birdList.value;
    if (selectedIndex === '' || birds.length === 0) {
      birdDetails.innerHTML = '<p>Выберите птицу для просмотра и редактирования</p>';
      return;
    }
    const bird = birds[parseInt(selectedIndex)];
    const json = bird.toJSON();
    let html = '<form id="editForm">';
    for (const key in json) {
      if (key === 'type') continue;
      const value = json[key];
      const type = typeof value === 'boolean' ? 'checkbox' : 'text';
      html += `<label>${key}:</label>`;
      if (type === 'checkbox') {
        html += `<input type="checkbox" name="${key}" ${value ? 'checked' : ''}>`;
      } else {
        html += `<input type="text" name="${key}" value="${value}">`;
      }
      html += '<br>';
    }
    html += '<button type="button" id="btnUpdate">Сохранить изменения</button>';
    html += '</form>';
    birdDetails.innerHTML = html;
    document.getElementById('btnUpdate')!.addEventListener('click', () => {
      updateBird(parseInt(selectedIndex));
    });
  }

  // --- Update bird from form ---
  function updateBird(index: number): void {
    const bird = birds[index];
    const form = document.getElementById('editForm') as HTMLFormElement;
    const inputs = form.querySelectorAll('input');
    const newData: any = {};
    inputs.forEach(input => {
      const name = input.getAttribute('name')!;
      if (input.type === 'checkbox') {
        newData[name] = (input as HTMLInputElement).checked;
      } else {
        const value = (input as HTMLInputElement).value;
        if (typeof (bird as any)[name] === 'number') {
          newData[name] = parseFloat(value);
          if (isNaN(newData[name])) {
            alert(`Поле ${name} должно быть числом`);
            throw new Error('Invalid number');
          }
        } else {
          newData[name] = value;
        }
      }
    });
    const type = bird.getType();
    const updatedBird = Bird.fromJSON({ type, ...newData });
    birds[index] = updatedBird;
    renderList();
    showStatus('Птица обновлена');
  }

  // --- Delete bird ---
  function deleteBird(): void {
    const selectedIndex = birdList.value;
    if (selectedIndex === '' || birds.length === 0) {
      alert('Нет выбранной птицы для удаления');
      return;
    }
    const name = birds[parseInt(selectedIndex)].name;
    birds.splice(parseInt(selectedIndex), 1);
    renderList();
    showStatus(`Птица "${name}" удалена`);
  }

  // --- Save to JSON file ---
  function saveToJson(): void {
    const jsonArray = birds.map(b => b.toJSON());
    const blob = new Blob([JSON.stringify(jsonArray, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'birds.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showStatus(`Сохранено ${birds.length} птиц в JSON`);
  }

  // --- Load from JSON file ---
  function loadFromJson(file: File): void {
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const json = JSON.parse(e.target!.result as string);
        if (!Array.isArray(json)) throw new Error('Expected array');
        const loaded: Bird[] = json.map((item: any) => Bird.fromJSON(item));
        birds = loaded;
        renderList();
        showStatus(`Загружено ${birds.length} птиц из JSON`);
      } catch (error) {
        alert('Ошибка загрузки JSON: ' + (error as Error).message);
      }
    };
    reader.readAsText(file);
  }

  // --- Modal logic ---
  function renderSpecificFields(): void {
    typeSpecificFields.innerHTML = '';
    const type = birdTypeSelect.value;
    if (!type) return;
    const typeReg = PluginTypeRegistry.getInstance();
    const fields = typeReg.getFields(type);
    if (fields.length === 0) return;

    fields.forEach(field => {
      const row = document.createElement('div');
      row.className = 'form-row';
      const label = document.createElement('label');
      label.textContent = field.label + ':';
      let input: HTMLInputElement;
      if (field.type === 'checkbox') {
        input = document.createElement('input');
        input.type = 'checkbox';
        input.id = 'new_' + field.key;
      } else {
        input = document.createElement('input');
        input.type = field.type === 'number' ? 'number' : 'text';
        input.id = 'new_' + field.key;
        input.placeholder = field.label;
        if (field.step) input.step = field.step;
        if (field.min) input.min = field.min;
      }
      row.appendChild(label);
      row.appendChild(input);
      typeSpecificFields.appendChild(row);
    });
  }

  function clearModalFields(): void {
    newName.value = '';
    newAge.value = '1';
    newWeight.value = '1.0';
    birdTypeSelect.value = '';
    typeSpecificFields.innerHTML = '';
  }

  function openAddModal(): void {
    clearModalFields();
    modalOverlay.style.display = 'flex';
  }

  function closeAddModal(): void {
    modalOverlay.style.display = 'none';
  }

  function addBirdFromModal(): void {
    const type = birdTypeSelect.value;
    if (!type) {
      alert('Выберите тип птицы');
      return;
    }
    const name = newName.value.trim();
    if (!name) {
      alert('Имя не может быть пустым');
      return;
    }
    const age = parseInt(newAge.value);
    if (isNaN(age) || age < 0) {
      alert('Возраст должен быть ≥0');
      return;
    }
    const weight = parseFloat(newWeight.value);
    if (isNaN(weight) || weight <= 0) {
      alert('Вес должен быть >0');
      return;
    }

    // Gather type-specific data from all inputs in the modal
    const specificData: any = {};
    const allInputs = typeSpecificFields.querySelectorAll('input');
    allInputs.forEach(input => {
      const key = input.id.replace('new_', '');
      if (input.type === 'checkbox') {
        specificData[key] = (input as HTMLInputElement).checked;
      } else if (input.type === 'number') {
        const val = parseFloat((input as HTMLInputElement).value);
        if (isNaN(val) || val < 0) {
          const label =
            input.labels?.[0]?.textContent || key;
          alert(`Поле "${label}" должно быть неотрицательным числом`);
          throw new Error('Invalid number');
        }
        specificData[key] = val;
      } else {
        const val = (input as HTMLInputElement).value.trim();
        if (!val) {
          const label =
            input.labels?.[0]?.textContent || key;
          alert(`Поле "${label}" обязательно`);
          throw new Error('Empty field');
        }
        specificData[key] = val;
      }
    });

    try {
      const birdData = { type, name, age, weight, ...specificData };
      const newBird = Bird.fromJSON(birdData);
      birds.push(newBird);
      renderList();
      closeAddModal();
      showStatus(`Птица "${name}" добавлена`);
    } catch (e) {
      alert('Ошибка создания птицы: ' + (e as Error).message);
    }
  }

  // --- Status message ---
  function showStatus(msg: string): void {
    statusMsg.textContent = msg;
    setTimeout(() => {
      if (statusMsg.textContent === msg) statusMsg.textContent = '';
    }, 3000);
  }

  // --- Event listeners ---
  birdTypeSelect.addEventListener('change', renderSpecificFields);
  btnModalAdd.addEventListener('click', addBirdFromModal);
  btnModalCancel.addEventListener('click', closeAddModal);
  modalOverlay.addEventListener('click', e => {
    if (e.target === modalOverlay) closeAddModal();
  });

  btnAdd.addEventListener('click', openAddModal);
  birdList.addEventListener('change', showSelectedBirdDetails);
  btnDelete.addEventListener('click', deleteBird);
  btnSaveJson.addEventListener('click', saveToJson);
  btnLoadJson.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', e => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) loadFromJson(file);
  });

  // Plugin loading
  btnLoadPluginFile.addEventListener('click', () => pluginFileInput.click());
  pluginFileInput.addEventListener('change', async e => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) {
      const ok = await pluginManager.loadPluginFromFile(file);
      if (ok) showStatus(`Плагин "${file.name}" загружен`);
    }
  });

  // --- Initialize ---
  populateTypeDropdown();
  renderHierarchy();
  renderPluginList();
  renderList();
});

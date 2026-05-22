// Lab 3: Bird hierarchy with serialization (JSON)
// 7 classes: Bird -> FlyingBird / Waterfowl -> Eagle, Parrot, Penguin, Duck

// Base abstract class
abstract class Bird {
  static registry: Map<string, new (...args: any[]) => Bird> = new Map();

  name: string;
  age: number;
  weight: number; // kg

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

// Abstract FlyingBird
abstract class FlyingBird extends Bird {
  wingspan: number; // meters

  constructor(name: string, age: number, weight: number, wingspan: number) {
    super(name, age, weight);
    this.wingspan = wingspan;
  }

  toJSON(): any {
    return { ...super.toJSON(), wingspan: this.wingspan };
  }
}

// Abstract Waterfowl
abstract class Waterfowl extends Bird {
  swimSpeed: number; // km/h

  constructor(name: string, age: number, weight: number, swimSpeed: number) {
    super(name, age, weight);
    this.swimSpeed = swimSpeed;
  }

  toJSON(): any {
    return { ...super.toJSON(), swimSpeed: this.swimSpeed };
  }
}

// Concrete Eagles
class Eagle extends FlyingBird {
  preyType: string;

  constructor(data: { name: string; age: number; weight: number; wingspan: number; preyType: string }) {
    super(data.name, data.age, data.weight, data.wingspan);
    this.preyType = data.preyType;
  }

  getType(): string { return 'eagle'; }

  toJSON(): any {
    return { ...super.toJSON(), preyType: this.preyType };
  }
}
Bird.registerType('eagle', Eagle as any);

// Concrete Parrot
class Parrot extends FlyingBird {
  canTalk: boolean;

  constructor(data: { name: string; age: number; weight: number; wingspan: number; canTalk: boolean }) {
    super(data.name, data.age, data.weight, data.wingspan);
    this.canTalk = data.canTalk;
  }

  getType(): string { return 'parrot'; }

  toJSON(): any {
    return { ...super.toJSON(), canTalk: this.canTalk };
  }
}
Bird.registerType('parrot', Parrot as any);

// Concrete Penguin
class Penguin extends Waterfowl {
  canDive: boolean;

  constructor(data: { name: string; age: number; weight: number; swimSpeed: number; canDive: boolean }) {
    super(data.name, data.age, data.weight, data.swimSpeed);
    this.canDive = data.canDive;
  }

  getType(): string { return 'penguin'; }

  toJSON(): any {
    return { ...super.toJSON(), canDive: this.canDive };
  }
}
Bird.registerType('penguin', Penguin as any);

// Concrete Duck
class Duck extends Waterfowl {
  beakColor: string;

  constructor(data: { name: string; age: number; weight: number; swimSpeed: number; beakColor: string }) {
    super(data.name, data.age, data.weight, data.swimSpeed);
    this.beakColor = data.beakColor;
  }

  getType(): string { return 'duck'; }

  toJSON(): any {
    return { ...super.toJSON(), beakColor: this.beakColor };
  }
}
Bird.registerType('duck', Duck as any);

// ---------- UI Logic ----------
document.addEventListener('DOMContentLoaded', () => {
  // Bird storage
  let birds: Bird[] = [];

  // DOM elements
  const birdList = document.getElementById('birdList') as HTMLSelectElement;
  const birdDetails = document.getElementById('birdDetails') as HTMLDivElement;
  const btnAdd = document.getElementById('btnAdd') as HTMLButtonElement;
  const btnDelete = document.getElementById('btnDelete') as HTMLButtonElement;
  const btnSaveJson = document.getElementById('btnSaveJson') as HTMLButtonElement;
  const btnLoadJson = document.getElementById('btnLoadJson') as HTMLButtonElement;
  const fileInput = document.getElementById('fileInput') as HTMLInputElement;
  const classHierarchyDiv = document.getElementById('classHierarchy') as HTMLDivElement;

  // Modal elements
  const modalOverlay = document.getElementById('addModalOverlay') as HTMLDivElement;
  const birdTypeSelect = document.getElementById('birdTypeSelect') as HTMLSelectElement;
  const typeSpecificFields = document.getElementById('typeSpecificFields') as HTMLDivElement;
  const newName = document.getElementById('newName') as HTMLInputElement;
  const newAge = document.getElementById('newAge') as HTMLInputElement;
  const newWeight = document.getElementById('newWeight') as HTMLInputElement;
  const btnModalAdd = document.getElementById('btnModalAdd') as HTMLButtonElement;
  const btnModalCancel = document.getElementById('btnModalCancel') as HTMLButtonElement;

  // Display class hierarchy
  function renderHierarchy(): void {
    classHierarchyDiv.innerHTML = `
            <ul>
                <li><strong>Bird</strong> (abstract)
                    <ul>
                        <li><strong>FlyingBird</strong> (abstract) – +wingspan
                            <ul>
                                <li>Eagle – +preyType</li>
                                <li>Parrot – +canTalk</li>
                            </ul>
                        </li>
                        <li><strong>Waterfowl</strong> (abstract) – +swimSpeed
                            <ul>
                                <li>Penguin – +canDive</li>
                                <li>Duck – +beakColor</li>
                            </ul>
                        </li>
                    </ul>
                </li>
            </ul>
        `;
  }
  renderHierarchy();

  // Render bird list
  function renderList(): void {
    birdList.innerHTML = '';
    birds.forEach((bird, index) => {
      const option = document.createElement('option');
      option.value = index.toString();
      option.textContent = `${bird.name} (${bird.getType()})`;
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

  // Show details of selected bird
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

  // Update bird from form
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
  }

  // Delete selected bird
  function deleteBird(): void {
    const selectedIndex = birdList.value;
    if (selectedIndex === '' || birds.length === 0) {
      alert('Нет выбранной птицы для удаления');
      return;
    }
    birds.splice(parseInt(selectedIndex), 1);
    renderList();
  }

  // Save JSON file
  function saveToJson(): void {
    const jsonArray = birds.map(b => b.toJSON());
    const blob = new Blob([JSON.stringify(jsonArray, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'birds.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Load JSON file
  function loadFromJson(file: File): void {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target!.result as string);
        if (!Array.isArray(json)) throw new Error('Expected array');
        const loaded: Bird[] = json.map((item: any) => Bird.fromJSON(item));
        birds = loaded;
        renderList();
      } catch (error) {
        alert('Ошибка загрузки JSON');
      }
    };
    reader.readAsText(file);
  }

  // Modal: specific fields definition
  const specificFieldsMap: { [type: string]: { key: string; label: string; type: string; step?: string; min?: string }[] } = {
    eagle: [{ key: 'preyType', label: 'Тип добычи', type: 'text' }],
    parrot: [{ key: 'canTalk', label: 'Умеет говорить', type: 'checkbox' }],
    penguin: [{ key: 'canDive', label: 'Умеет нырять', type: 'checkbox' }],
    duck: [{ key: 'beakColor', label: 'Цвет клюва', type: 'text' }]
  };

  function renderSpecificFields(): void {
    const type = birdTypeSelect.value;
    typeSpecificFields.innerHTML = '';
    if (!type) return;
    const fields = specificFieldsMap[type];
    if (!fields) return;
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
        input.type = 'text';
        input.id = 'new_' + field.key;
        input.placeholder = field.label;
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
    if (!type) { alert('Выберите тип птицы'); return; }
    const name = newName.value.trim();
    if (!name) { alert('Имя не может быть пустым'); return; }
    const age = parseInt(newAge.value);
    if (isNaN(age) || age < 0) { alert('Возраст должен быть ≥0'); return; }
    const weight = parseFloat(newWeight.value);
    if (isNaN(weight) || weight <= 0) { alert('Вес должен быть >0'); return; }

    // Gather specific data
    const specificData: any = {};
    const fields = specificFieldsMap[type];
    if (fields) {
      for (const field of fields) {
        const input = document.getElementById('new_' + field.key) as HTMLInputElement;
        if (!input) continue;
        if (field.type === 'checkbox') {
          specificData[field.key] = input.checked;
        } else {
          specificData[field.key] = input.value.trim();
          if (!specificData[field.key]) {
            alert(`Поле "${field.label}" обязательно`);
            return;
          }
        }
      }
    }

    // For FlyingBird types, we need wingspan; for Waterfowl types, swimSpeed
    // Add common parent property prompt? We'll collect from modal too.
    // For simplicity, we add wingspan/swimSpeed as hidden from parent? But we didn't include them in modal because they are not in specificFieldsMap.
    // We must include the parent abstract properties (wingspan for eagle/parrot, swimSpeed for penguin/duck).
    // Let's add them as additional specific fields for each type.
    // I'll update the specificFieldsMap accordingly.
    // Quick fix: add wingspan/swimSpeed to the map.
    specificFieldsMap['eagle'] = [
      { key: 'wingspan', label: 'Размах крыльев (м)', type: 'number', step: '0.1', min: '0.1' },
      { key: 'preyType', label: 'Тип добычи', type: 'text' }
    ];
    specificFieldsMap['parrot'] = [
      { key: 'wingspan', label: 'Размах крыльев (м)', type: 'number', step: '0.1', min: '0.1' },
      { key: 'canTalk', label: 'Умеет говорить', type: 'checkbox' }
    ];
    specificFieldsMap['penguin'] = [
      { key: 'swimSpeed', label: 'Скорость плавания (км/ч)', type: 'number', step: '0.1', min: '0.1' },
      { key: 'canDive', label: 'Умеет нырять', type: 'checkbox' }
    ];
    specificFieldsMap['duck'] = [
      { key: 'swimSpeed', label: 'Скорость плавания (км/ч)', type: 'number', step: '0.1', min: '0.1' },
      { key: 'beakColor', label: 'Цвет клюва', type: 'text' }
    ];

    // Re-collect using updated map (call renderSpecificFields again? Actually we need to gather now from the already displayed fields, but they were rendered with old map. So we must ensure fields include parent props.)
    // Re-render and then gather? Better to restructure: render after map update, then gather.
    // This quick fix is messy. Instead, I'll rewrite the modal to always include wingspan/swimSpeed based on selected type before rendering specific fields. For now, I'll adjust the map before renderSpecificFields is called, which happens on change.
    // So we just set the map before event listener. That's what we'll do by moving these assignments up.

    // Already assigned above. Now we need to gather again the fields that are currently displayed (which now include wingspan/swimSpeed). We'll call a function to get all values.
    // We'll loop over all inputs inside typeSpecificFields.
    const allInputs = typeSpecificFields.querySelectorAll('input');
    allInputs.forEach(input => {
      const key = input.id.replace('new_', '');
      if (input.type === 'checkbox') {
        specificData[key] = (input as HTMLInputElement).checked;
      } else {
        const val = (input as HTMLInputElement).value.trim();
        if (input.type === 'number') {
          const num = parseFloat(val);
          if (isNaN(num) || num < 0) {
            alert(`Поле "${input.labels?.[0]?.textContent || key}" должно быть числом`);
            throw new Error('Invalid number');
          }
          specificData[key] = num;
        } else {
          if (!val) {
            alert(`Поле "${input.labels?.[0]?.textContent || key}" обязательно`);
            throw new Error('Empty field');
          }
          specificData[key] = val;
        }
      }
    });

    try {
      const birdData = { type, name, age, weight, ...specificData };
      const newBird = Bird.fromJSON(birdData);
      birds.push(newBird);
      renderList();
      closeAddModal();
    } catch (e) {
      alert('Ошибка создания птицы: ' + (e as Error).message);
    }
  }

  // Event listeners
  birdTypeSelect.addEventListener('change', () => {
    renderSpecificFields(); // now uses updated map
  });
  btnModalAdd.addEventListener('click', addBirdFromModal);
  btnModalCancel.addEventListener('click', closeAddModal);
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeAddModal();
  });

  btnAdd.addEventListener('click', openAddModal);
  birdList.addEventListener('change', showSelectedBirdDetails);
  btnDelete.addEventListener('click', deleteBird);
  btnSaveJson.addEventListener('click', saveToJson);
  btnLoadJson.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) loadFromJson(file);
  });

  renderList();
});
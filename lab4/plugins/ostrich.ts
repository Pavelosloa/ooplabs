// Plugin: Ostrich — extends Bird directly (flightless, not waterfowl)
// Demonstrates a class that inherits directly from Bird

class Ostrich extends (window as any).Bird {
  runSpeed: number;    // km/h
  eggWeight: number;   // kg per egg

  constructor(data: {
    name: string;
    age: number;
    weight: number;
    runSpeed: number;
    eggWeight: number;
  }) {
    super(data.name, data.age, data.weight);
    this.runSpeed = data.runSpeed;
    this.eggWeight = data.eggWeight;
  }

  getType(): string {
    return 'ostrich';
  }

  toJSON(): any {
    return {
      ...super.toJSON(),
      runSpeed: this.runSpeed,
      eggWeight: this.eggWeight
    };
  }
}

(window as any).Bird.registerType('ostrich', Ostrich as any);

(window as any).PluginTypeRegistry.getInstance().register({
  type: 'ostrich',
  label: 'Страус',
  parentClass: 'Bird',
  fields: [
    { key: 'runSpeed', label: 'Скорость бега (км/ч)', type: 'number', step: '1', min: '1', required: true },
    { key: 'eggWeight', label: 'Вес яйца (кг)', type: 'number', step: '0.1', min: '0.1', required: true }
  ]
});

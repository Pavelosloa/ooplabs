// Plugin: Hummingbird — extends FlyingBird
// This plugin adds a new bird type to the hierarchy

class Hummingbird extends (window as any).FlyingBird {
  wingBeatRate: number; // beats per second
  beakLength: number;   // cm

  constructor(data: {
    name: string;
    age: number;
    weight: number;
    wingspan: number;
    wingBeatRate: number;
    beakLength: number;
  }) {
    super(data.name, data.age, data.weight, data.wingspan);
    this.wingBeatRate = data.wingBeatRate;
    this.beakLength = data.beakLength;
  }

  getType(): string {
    return 'hummingbird';
  }

  toJSON(): any {
    return {
      ...super.toJSON(),
      wingBeatRate: this.wingBeatRate,
      beakLength: this.beakLength
    };
  }
}

(window as any).Bird.registerType('hummingbird', Hummingbird as any);

// Register UI metadata for the new type
(window as any).PluginTypeRegistry.getInstance().register({
  type: 'hummingbird',
  label: 'Колибри',
  parentClass: 'FlyingBird',
  fields: [
    { key: 'wingspan', label: 'Размах крыльев (м)', type: 'number', step: '0.01', min: '0.01', required: true },
    { key: 'wingBeatRate', label: 'Частота взмахов (Гц)', type: 'number', step: '1', min: '1', required: true },
    { key: 'beakLength', label: 'Длина клюва (см)', type: 'number', step: '0.1', min: '0.1', required: true }
  ]
});

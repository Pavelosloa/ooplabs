/**
 * Base Bird class hierarchy for OOP labs
 * Domain: Birds classification system
 */

// Registry pattern to avoid if-else/switch-case for extensibility
export class BirdRegistry {
  private static classes = new Map<string, new (...args: any[]) => Bird>();

  static register(type: string, constructor: new (...args: any[]) => Bird): void {
    this.classes.set(type, constructor);
  }

  static create(type: string, data: any): Bird {
    const Constructor = this.classes.get(type);
    if (!Constructor) {
      throw new Error(`Unknown bird type: ${type}`);
    }
    return new Constructor(data);
  }

  static getTypes(): string[] {
    return Array.from(this.classes.keys());
  }
}

// Abstract base class
export abstract class Bird {
  constructor(
    public id: string,
    public name: string,
    public age: number,
    public weight: number
  ) {}

  abstract getType(): string;
  abstract getDescription(): string;

  toJSON(): any {
    return {
      type: this.getType(),
      id: this.id,
      name: this.name,
      age: this.age,
      weight: this.weight,
      ...this.getSpecificData()
    };
  }

  protected abstract getSpecificData(): any;
}

// Waterfowl category
export class Waterfowl extends Bird {
  constructor(
    id: string,
    name: string,
    age: number,
    weight: number,
    public swimSpeed: number
  ) {
    super(id, name, age, weight);
  }

  getType(): string {
    return 'Waterfowl';
  }

  getDescription(): string {
    return `${this.name} - waterfowl, swim speed: ${this.swimSpeed} km/h`;
  }

  protected getSpecificData(): any {
    return { swimSpeed: this.swimSpeed };
  }
}

export class Duck extends Waterfowl {
  constructor(
    id: string,
    name: string,
    age: number,
    weight: number,
    swimSpeed: number,
    public quackVolume: number
  ) {
    super(id, name, age, weight, swimSpeed);
  }

  getType(): string {
    return 'Duck';
  }

  getDescription(): string {
    return `${this.name} - duck, quack volume: ${this.quackVolume} dB`;
  }

  protected getSpecificData(): any {
    return { ...super.getSpecificData(), quackVolume: this.quackVolume };
  }
}

export class Swan extends Waterfowl {
  constructor(
    id: string,
    name: string,
    age: number,
    weight: number,
    swimSpeed: number,
    public neckLength: number
  ) {
    super(id, name, age, weight, swimSpeed);
  }

  getType(): string {
    return 'Swan';
  }

  getDescription(): string {
    return `${this.name} - swan, neck length: ${this.neckLength} cm`;
  }

  protected getSpecificData(): any {
    return { ...super.getSpecificData(), neckLength: this.neckLength };
  }
}

// Raptor category
export class Raptor extends Bird {
  constructor(
    id: string,
    name: string,
    age: number,
    weight: number,
    public clawLength: number
  ) {
    super(id, name, age, weight);
  }

  getType(): string {
    return 'Raptor';
  }

  getDescription(): string {
    return `${this.name} - raptor, claw length: ${this.clawLength} cm`;
  }

  protected getSpecificData(): any {
    return { clawLength: this.clawLength };
  }
}

export class Eagle extends Raptor {
  constructor(
    id: string,
    name: string,
    age: number,
    weight: number,
    clawLength: number,
    public wingspan: number
  ) {
    super(id, name, age, weight, clawLength);
  }

  getType(): string {
    return 'Eagle';
  }

  getDescription(): string {
    return `${this.name} - eagle, wingspan: ${this.wingspan} cm`;
  }

  protected getSpecificData(): any {
    return { ...super.getSpecificData(), wingspan: this.wingspan };
  }
}

export class Owl extends Raptor {
  constructor(
    id: string,
    name: string,
    age: number,
    weight: number,
    clawLength: number,
    public nightVisionRange: number
  ) {
    super(id, name, age, weight, clawLength);
  }

  getType(): string {
    return 'Owl';
  }

  getDescription(): string {
    return `${this.name} - owl, night vision: ${this.nightVisionRange} m`;
  }

  protected getSpecificData(): any {
    return { ...super.getSpecificData(), nightVisionRange: this.nightVisionRange };
  }
}

// Songbird category
export class Songbird extends Bird {
  constructor(
    id: string,
    name: string,
    age: number,
    weight: number,
    public songDuration: number
  ) {
    super(id, name, age, weight);
  }

  getType(): string {
    return 'Songbird';
  }

  getDescription(): string {
    return `${this.name} - songbird, song duration: ${this.songDuration} sec`;
  }

  protected getSpecificData(): any {
    return { songDuration: this.songDuration };
  }
}

export class Nightingale extends Songbird {
  constructor(
    id: string,
    name: string,
    age: number,
    weight: number,
    songDuration: number,
    public melodyComplexity: number
  ) {
    super(id, name, age, weight, songDuration);
  }

  getType(): string {
    return 'Nightingale';
  }

  getDescription(): string {
    return `${this.name} - nightingale, melody complexity: ${this.melodyComplexity}/10`;
  }

  protected getSpecificData(): any {
    return { ...super.getSpecificData(), melodyComplexity: this.melodyComplexity };
  }
}

// Register all classes
BirdRegistry.register('Waterfowl', Waterfowl);
BirdRegistry.register('Duck', Duck);
BirdRegistry.register('Swan', Swan);
BirdRegistry.register('Raptor', Raptor);
BirdRegistry.register('Eagle', Eagle);
BirdRegistry.register('Owl', Owl);
BirdRegistry.register('Songbird', Songbird);
BirdRegistry.register('Nightingale', Nightingale);

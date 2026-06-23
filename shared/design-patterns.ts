/**
 * Lab 6: Design Patterns
 * Adapter pattern for plugins + additional patterns
 */

import { IProcessorPlugin } from '../shared/processor-system.js';
import { PluginMetadata, PluginSignature } from '../shared/plugin-system.js';

/**
 * Legacy processor interface (old format)
 * Represents a third-party processor with different interface
 */
export interface ILegacyProcessor {
  name: string;
  version: string;
  encode(input: string): string;
  decode(input: string): string;
}

/**
 * Adapter Pattern: Adapts legacy processor to IProcessorPlugin interface
 * Allows integration of third-party processors without modifying their code
 */
export class ProcessorAdapter implements IProcessorPlugin {
  metadata: PluginMetadata;
  signature: PluginSignature;

  constructor(private legacyProcessor: ILegacyProcessor) {
    // Adapt legacy metadata to plugin metadata
    this.metadata = {
      name: `${legacyProcessor.name}Adapter`,
      version: legacyProcessor.version,
      author: 'Adapter',
      description: `Adapted legacy processor: ${legacyProcessor.name}`,
      activationDate: new Date().toISOString()
    };

    // Generate placeholder signature
    this.signature = {
      hash: 'adapter_hash',
      signature: 'adapter_signature',
      timestamp: Date.now(),
      publicKey: 'adapter_key'
    };
  }

  initialize(): void {
    console.log(`Adapter initialized for ${this.legacyProcessor.name}`);
  }

  getProcessorName(): string {
    return this.legacyProcessor.name;
  }

  /**
   * Adapt encode method to processBeforeSave
   */
  async processBeforeSave(data: string): Promise<string> {
    return this.legacyProcessor.encode(data);
  }

  /**
   * Adapt decode method to processAfterLoad
   */
  async processAfterLoad(data: string): Promise<string> {
    return this.legacyProcessor.decode(data);
  }

  destroy?(): void {
    console.log(`Adapter destroyed for ${this.legacyProcessor.name}`);
  }
}

/**
 * Example legacy processor: ROT13 cipher
 */
export class ROT13Processor implements ILegacyProcessor {
  name = 'ROT13';
  version = '1.0.0';

  /**
   * Encode using ROT13 cipher
   */
  encode(input: string): string {
    return input.replace(/[a-zA-Z]/g, (char) => {
      const start = char <= 'Z' ? 65 : 97;
      return String.fromCharCode(((char.charCodeAt(0) - start + 13) % 26) + start);
    });
  }

  /**
   * Decode using ROT13 cipher (same as encode)
   */
  decode(input: string): string {
    return this.encode(input); // ROT13 is symmetric
  }
}

/**
 * Example legacy processor: Reverse string
 */
export class ReverseProcessor implements ILegacyProcessor {
  name = 'Reverse';
  version = '1.0.0';

  /**
   * Reverse string
   */
  encode(input: string): string {
    return input.split('').reverse().join('');
  }

  /**
   * Reverse back
   */
  decode(input: string): string {
    return this.encode(input); // Reversing twice gives original
  }
}

/**
 * Singleton Pattern: Plugin Registry
 * Ensures only one instance of registry exists
 * Provides global access point to registered adapters
 */
export class AdapterRegistry {
  private static instance: AdapterRegistry;
  private adapters: Map<string, ProcessorAdapter> = new Map();

  private constructor() {
    // Private constructor prevents direct instantiation
  }

  /**
   * Get singleton instance
   */
  static getInstance(): AdapterRegistry {
    if (!AdapterRegistry.instance) {
      AdapterRegistry.instance = new AdapterRegistry();
    }
    return AdapterRegistry.instance;
  }

  /**
   * Register an adapter
   */
  registerAdapter(name: string, adapter: ProcessorAdapter): void {
    this.adapters.set(name, adapter);
    console.log(`Adapter registered: ${name}`);
  }

  /**
   * Get adapter by name
   */
  getAdapter(name: string): ProcessorAdapter | undefined {
    return this.adapters.get(name);
  }

  /**
   * Get all adapters
   */
  getAllAdapters(): ProcessorAdapter[] {
    return Array.from(this.adapters.values());
  }

  /**
   * Check if adapter exists
   */
  hasAdapter(name: string): boolean {
    return this.adapters.has(name);
  }
}

/**
 * Observer Pattern: Plugin Event System
 * Allows components to subscribe to plugin events
 */
export interface IPluginObserver {
  onPluginLoaded(pluginName: string): void;
  onPluginUnloaded(pluginName: string): void;
  onPluginError(pluginName: string, error: string): void;
}

export class PluginEventManager {
  private observers: Set<IPluginObserver> = new Set();

  /**
   * Subscribe to plugin events
   */
  subscribe(observer: IPluginObserver): void {
    this.observers.add(observer);
  }

  /**
   * Unsubscribe from plugin events
   */
  unsubscribe(observer: IPluginObserver): void {
    this.observers.delete(observer);
  }

  /**
   * Notify all observers of plugin load
   */
  notifyPluginLoaded(pluginName: string): void {
    this.observers.forEach(observer => {
      observer.onPluginLoaded(pluginName);
    });
  }

  /**
   * Notify all observers of plugin unload
   */
  notifyPluginUnloaded(pluginName: string): void {
    this.observers.forEach(observer => {
      observer.onPluginUnloaded(pluginName);
    });
  }

  /**
   * Notify all observers of plugin error
   */
  notifyPluginError(pluginName: string, error: string): void {
    this.observers.forEach(observer => {
      observer.onPluginError(pluginName, error);
    });
  }
}

/**
 * Factory Pattern: Adapter Factory
 * Creates appropriate adapters for different legacy processor types
 */
export class AdapterFactory {
  /**
   * Create adapter for legacy processor
   */
  static createAdapter(type: string): ProcessorAdapter | null {
    let legacyProcessor: ILegacyProcessor;

    switch (type.toLowerCase()) {
      case 'rot13':
        legacyProcessor = new ROT13Processor();
        break;
      case 'reverse':
        legacyProcessor = new ReverseProcessor();
        break;
      default:
        console.error(`Unknown processor type: ${type}`);
        return null;
    }

    return new ProcessorAdapter(legacyProcessor);
  }

  /**
   * Get available adapter types
   */
  static getAvailableTypes(): string[] {
    return ['rot13', 'reverse'];
  }
}

/**
 * Decorator Pattern: Logging Processor Decorator
 * Adds logging functionality to any processor without modifying it
 */
export class LoggingProcessorDecorator implements IProcessorPlugin {
  constructor(private processor: IProcessorPlugin) {}

  get metadata(): PluginMetadata {
    return this.processor.metadata;
  }

  get signature(): PluginSignature {
    return this.processor.signature;
  }

  initialize(): void {
    console.log(`[LOG] Initializing processor: ${this.getProcessorName()}`);
    this.processor.initialize();
  }

  getProcessorName(): string {
    return this.processor.getProcessorName();
  }

  async processBeforeSave(data: string): Promise<string> {
    console.log(`[LOG] Processing before save: ${this.getProcessorName()}`);
    console.log(`[LOG] Input size: ${data.length} bytes`);
    const startTime = performance.now();

    const result = await this.processor.processBeforeSave(data);

    const endTime = performance.now();
    console.log(`[LOG] Output size: ${result.length} bytes`);
    console.log(`[LOG] Processing time: ${(endTime - startTime).toFixed(2)}ms`);

    return result;
  }

  async processAfterLoad(data: string): Promise<string> {
    console.log(`[LOG] Processing after load: ${this.getProcessorName()}`);
    console.log(`[LOG] Input size: ${data.length} bytes`);
    const startTime = performance.now();

    const result = await this.processor.processAfterLoad(data);

    const endTime = performance.now();
    console.log(`[LOG] Output size: ${result.length} bytes`);
    console.log(`[LOG] Processing time: ${(endTime - startTime).toFixed(2)}ms`);

    return result;
  }

  getConfigUI?(): HTMLElement {
    return this.processor.getConfigUI?.() || document.createElement('div');
  }

  getConfig?(): any {
    return this.processor.getConfig?.();
  }

  setConfig?(config: any): void {
    this.processor.setConfig?.(config);
  }

  destroy?(): void {
    console.log(`[LOG] Destroying processor: ${this.getProcessorName()}`);
    this.processor.destroy?.();
  }
}

/**
 * Lab 5: Data Processor Plugins
 * Interface for plugins that process data before save/after load
 */

import { Bird } from '../shared/birds.js';
import { IPlugin } from '../shared/plugin-system.js';

/**
 * Processor plugin interface
 * Processes bird data before serialization or after deserialization
 */
export interface IProcessorPlugin extends IPlugin {
  /**
   * Get processor name for UI
   */
  getProcessorName(): string;

  /**
   * Process data before saving to file
   */
  processBeforeSave(data: string): Promise<string>;

  /**
   * Process data after loading from file
   */
  processAfterLoad(data: string): Promise<string>;

  /**
   * Get configuration UI element
   */
  getConfigUI?(): HTMLElement;

  /**
   * Get current configuration
   */
  getConfig?(): any;

  /**
   * Set configuration
   */
  setConfig?(config: any): void;
}

/**
 * Processor manager - manages data processing plugins
 */
export class ProcessorManager {
  private processors: Map<string, IProcessorPlugin> = new Map();
  private activeProcessors: Set<string> = new Set();

  /**
   * Register a processor plugin
   */
  registerProcessor(plugin: IProcessorPlugin): void {
    this.processors.set(plugin.getProcessorName(), plugin);
    plugin.initialize();
  }

  /**
   * Enable a processor
   */
  enableProcessor(name: string): void {
    if (this.processors.has(name)) {
      this.activeProcessors.add(name);
    }
  }

  /**
   * Disable a processor
   */
  disableProcessor(name: string): void {
    this.activeProcessors.delete(name);
  }

  /**
   * Check if processor is enabled
   */
  isEnabled(name: string): boolean {
    return this.activeProcessors.has(name);
  }

  /**
   * Get all registered processors
   */
  getAllProcessors(): IProcessorPlugin[] {
    return Array.from(this.processors.values());
  }

  /**
   * Get processor by name
   */
  getProcessor(name: string): IProcessorPlugin | undefined {
    return this.processors.get(name);
  }

  /**
   * Process data through all active processors before save
   */
  async processBeforeSave(data: string): Promise<string> {
    let processed = data;

    for (const name of this.activeProcessors) {
      const processor = this.processors.get(name);
      if (processor) {
        processed = await processor.processBeforeSave(processed);
      }
    }

    return processed;
  }

  /**
   * Process data through all active processors after load (reverse order)
   */
  async processAfterLoad(data: string): Promise<string> {
    let processed = data;

    // Process in reverse order
    const activeArray = Array.from(this.activeProcessors).reverse();
    for (const name of activeArray) {
      const processor = this.processors.get(name);
      if (processor) {
        processed = await processor.processAfterLoad(processed);
      }
    }

    return processed;
  }

  /**
   * Save processor configuration
   */
  saveConfig(): any {
    const config: any = {
      active: Array.from(this.activeProcessors),
      processors: {}
    };

    this.processors.forEach((processor, name) => {
      if (processor.getConfig) {
        config.processors[name] = processor.getConfig();
      }
    });

    return config;
  }

  /**
   * Load processor configuration
   */
  loadConfig(config: any): void {
    if (config.active) {
      this.activeProcessors = new Set(config.active);
    }

    if (config.processors) {
      Object.keys(config.processors).forEach(name => {
        const processor = this.processors.get(name);
        if (processor && processor.setConfig) {
          processor.setConfig(config.processors[name]);
        }
      });
    }
  }
}

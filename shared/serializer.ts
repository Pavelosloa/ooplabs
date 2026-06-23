/**
 * Generic serialization service for Bird objects
 * Supports JSON format with extensibility
 */

import { Bird, BirdRegistry } from './birds.js';

export class BirdSerializer {
  /**
   * Serialize array of birds to JSON string
   */
  static serialize(birds: Bird[]): string {
    const data = birds.map(bird => bird.toJSON());
    return JSON.stringify(data, null, 2);
  }

  /**
   * Deserialize JSON string to array of birds
   */
  static deserialize(json: string): Bird[] {
    const data = JSON.parse(json);
    if (!Array.isArray(data)) {
      throw new Error('Invalid JSON format: expected array');
    }

    return data.map(item => {
      const { type, ...props } = item;
      return BirdRegistry.create(type, props);
    });
  }

  /**
   * Save birds to browser localStorage
   */
  static saveToStorage(key: string, birds: Bird[]): void {
    const json = this.serialize(birds);
    localStorage.setItem(key, json);
  }

  /**
   * Load birds from browser localStorage
   */
  static loadFromStorage(key: string): Bird[] {
    const json = localStorage.getItem(key);
    if (!json) {
      return [];
    }
    return this.deserialize(json);
  }

  /**
   * Download birds as JSON file
   */
  static downloadAsFile(birds: Bird[], filename: string = 'birds.json'): void {
    const json = this.serialize(birds);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Upload birds from JSON file
   */
  static uploadFromFile(file: File): Promise<Bird[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const json = e.target?.result as string;
          const birds = this.deserialize(json);
          resolve(birds);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  }
}

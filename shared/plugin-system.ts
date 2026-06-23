/**
 * Lab 4: Plugin System with Cryptographic Signatures
 * Plugin interface and signature verification
 */

import { Bird } from '../shared/birds.js';

/**
 * Plugin metadata interface
 */
export interface PluginMetadata {
  name: string;
  version: string;
  author: string;
  description: string;
  activationDate: string; // ISO date string
  expirationDate?: string; // Optional expiration
}

/**
 * Plugin signature for verification
 */
export interface PluginSignature {
  hash: string; // SHA-256 hash of plugin code
  signature: string; // Encrypted hash with private key
  timestamp: number; // Unix timestamp
  publicKey: string; // Public key for verification
}

/**
 * Base plugin interface
 */
export interface IPlugin {
  metadata: PluginMetadata;
  signature: PluginSignature;

  /**
   * Initialize plugin
   */
  initialize(): void;

  /**
   * Get plugin UI elements
   */
  getUI?(): HTMLElement;

  /**
   * Cleanup on plugin unload
   */
  destroy?(): void;
}

/**
 * Bird plugin interface - adds new bird types
 */
export interface IBirdPlugin extends IPlugin {
  /**
   * Get bird class constructor
   */
  getBirdClass(): new (...args: any[]) => Bird;

  /**
   * Get bird type name
   */
  getBirdType(): string;

  /**
   * Get form fields configuration
   */
  getFormFields(): Array<{name: string, label: string, type: string}>;
}

/**
 * Plugin signature generator and verifier
 */
export class PluginSignatureService {
  private static readonly ALGORITHM = 'RSASSA-PKCS1-v1_5';
  private static readonly HASH = 'SHA-256';

  /**
   * Generate RSA key pair for signing
   */
  static async generateKeyPair(): Promise<{publicKey: string, privateKey: string}> {
    const keyPair = await crypto.subtle.generateKey(
      {
        name: this.ALGORITHM,
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: this.HASH,
      },
      true,
      ['sign', 'verify']
    );

    const publicKey = await crypto.subtle.exportKey('spki', keyPair.publicKey);
    const privateKey = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);

    return {
      publicKey: this.arrayBufferToBase64(publicKey),
      privateKey: this.arrayBufferToBase64(privateKey)
    };
  }

  /**
   * Sign plugin code
   */
  static async signPlugin(
    pluginCode: string,
    privateKeyBase64: string
  ): Promise<PluginSignature> {
    // Calculate hash of plugin code
    const encoder = new TextEncoder();
    const data = encoder.encode(pluginCode);
    const hashBuffer = await crypto.subtle.digest(this.HASH, data);
    const hash = this.arrayBufferToBase64(hashBuffer);

    // Import private key
    const privateKeyBuffer = this.base64ToArrayBuffer(privateKeyBase64);
    const privateKey = await crypto.subtle.importKey(
      'pkcs8',
      privateKeyBuffer,
      {
        name: this.ALGORITHM,
        hash: this.HASH,
      },
      false,
      ['sign']
    );

    // Sign the hash
    const signatureBuffer = await crypto.subtle.sign(
      this.ALGORITHM,
      privateKey,
      hashBuffer
    );

    const signature = this.arrayBufferToBase64(signatureBuffer);

    // Export public key for verification
    const publicKeyBuffer = this.base64ToArrayBuffer(privateKeyBase64);
    const keyData = await crypto.subtle.importKey(
      'pkcs8',
      publicKeyBuffer,
      {
        name: this.ALGORITHM,
        hash: this.HASH,
      },
      true,
      ['sign']
    );
    const publicKeyExport = await crypto.subtle.exportKey('spki', keyData);
    const publicKey = this.arrayBufferToBase64(publicKeyExport);

    return {
      hash,
      signature,
      timestamp: Date.now(),
      publicKey: privateKeyBase64 // In real scenario, derive public from private
    };
  }

  /**
   * Verify plugin signature
   */
  static async verifyPlugin(
    pluginCode: string,
    signature: PluginSignature,
    metadata: PluginMetadata
  ): Promise<{valid: boolean, reason?: string}> {
    try {
      // Check activation date
      const now = new Date();
      const activationDate = new Date(metadata.activationDate);

      if (now < activationDate) {
        return { valid: false, reason: 'Plugin not yet active' };
      }

      // Check expiration date
      if (metadata.expirationDate) {
        const expirationDate = new Date(metadata.expirationDate);
        if (now > expirationDate) {
          return { valid: false, reason: 'Plugin expired' };
        }
      }

      // Verify code integrity (hash)
      const encoder = new TextEncoder();
      const data = encoder.encode(pluginCode);
      const hashBuffer = await crypto.subtle.digest(this.HASH, data);
      const hash = this.arrayBufferToBase64(hashBuffer);

      if (hash !== signature.hash) {
        return { valid: false, reason: 'Code integrity check failed' };
      }

      // Verify signature with public key
      const publicKeyBuffer = this.base64ToArrayBuffer(signature.publicKey);
      const publicKey = await crypto.subtle.importKey(
        'spki',
        publicKeyBuffer,
        {
          name: this.ALGORITHM,
          hash: this.HASH,
        },
        false,
        ['verify']
      );

      const signatureBuffer = this.base64ToArrayBuffer(signature.signature);
      const valid = await crypto.subtle.verify(
        this.ALGORITHM,
        publicKey,
        signatureBuffer,
        hashBuffer
      );

      if (!valid) {
        return { valid: false, reason: 'Signature verification failed' };
      }

      return { valid: true };
    } catch (error) {
      return { valid: false, reason: `Verification error: ${error}` };
    }
  }

  /**
   * Helper: ArrayBuffer to Base64
   */
  private static arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  /**
   * Helper: Base64 to ArrayBuffer
   */
  private static base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
}

/**
 * Plugin manager - loads and manages plugins
 */
export class PluginManager {
  private plugins: Map<string, IPlugin> = new Map();
  private pluginCallbacks: Array<(plugin: IPlugin) => void> = [];

  /**
   * Register callback for plugin load events
   */
  onPluginLoaded(callback: (plugin: IPlugin) => void): void {
    this.pluginCallbacks.push(callback);
  }

  /**
   * Load plugin from module
   */
  async loadPlugin(pluginModule: any): Promise<{success: boolean, error?: string}> {
    try {
      // Validate plugin structure
      if (!pluginModule.metadata || !pluginModule.signature) {
        return { success: false, error: 'Invalid plugin structure' };
      }

      // Get plugin code for verification (in real scenario, read from file)
      const pluginCode = pluginModule.toString();

      // Verify signature
      const verification = await PluginSignatureService.verifyPlugin(
        pluginCode,
        pluginModule.signature,
        pluginModule.metadata
      );

      if (!verification.valid) {
        return { success: false, error: verification.reason };
      }

      // Create plugin instance
      const plugin: IPlugin = pluginModule;

      // Initialize plugin
      plugin.initialize();

      // Store plugin
      this.plugins.set(plugin.metadata.name, plugin);

      // Notify callbacks
      this.pluginCallbacks.forEach(cb => cb(plugin));

      return { success: true };
    } catch (error) {
      return { success: false, error: `Failed to load plugin: ${error}` };
    }
  }

  /**
   * Get loaded plugin by name
   */
  getPlugin(name: string): IPlugin | undefined {
    return this.plugins.get(name);
  }

  /**
   * Get all loaded plugins
   */
  getAllPlugins(): IPlugin[] {
    return Array.from(this.plugins.values());
  }

  /**
   * Unload plugin
   */
  unloadPlugin(name: string): void {
    const plugin = this.plugins.get(name);
    if (plugin && plugin.destroy) {
      plugin.destroy();
    }
    this.plugins.delete(name);
  }
}

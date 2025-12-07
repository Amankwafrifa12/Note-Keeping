import * as FileSystem from 'expo-file-system/legacy';

export class FileManager {
  private static readonly BASE_DIR = `${FileSystem.documentDirectory}shopnote/`;
  private static readonly ATTACHMENTS_DIR = `${this.BASE_DIR}attachments/`;
  private static readonly IMAGES_DIR = `${this.ATTACHMENTS_DIR}images/`;
  private static readonly AUDIO_DIR = `${this.ATTACHMENTS_DIR}audio/`;
  private static readonly CANVAS_DIR = `${this.ATTACHMENTS_DIR}canvas/`;
  private static readonly EXPORTS_DIR = `${this.BASE_DIR}exports/`;

  /**
   * Initialize directory structure
   */
  static async initialize(): Promise<void> {
    const dirs = [
      this.BASE_DIR,
      this.ATTACHMENTS_DIR,
      this.IMAGES_DIR,
      this.AUDIO_DIR,
      this.CANVAS_DIR,
      this.EXPORTS_DIR,
    ];

    for (const dir of dirs) {
      const info = await FileSystem.getInfoAsync(dir);
      if (!info.exists) {
        await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
      }
    }

    console.log('📁 File system initialized');
  }

  /**
   * Get directory for file type
   */
  static getDirectory(type: 'image' | 'audio' | 'canvas' | 'export'): string {
    switch (type) {
      case 'image':
        return this.IMAGES_DIR;
      case 'audio':
        return this.AUDIO_DIR;
      case 'canvas':
        return this.CANVAS_DIR;
      case 'export':
        return this.EXPORTS_DIR;
      default:
        return this.BASE_DIR;
    }
  }

  /**
   * Save file to storage
   */
  static async saveFile(
    sourceUri: string,
    type: 'image' | 'audio' | 'canvas',
    filename: string
  ): Promise<string> {
    const dir = this.getDirectory(type);
    const destUri = `${dir}${filename}`;

    await FileSystem.copyAsync({
      from: sourceUri,
      to: destUri,
    });

    return destUri;
  }

  /**
   * Delete file from storage
   */
  static async deleteFile(uri: string): Promise<void> {
    try {
      const info = await FileSystem.getInfoAsync(uri);
      if (info.exists) {
        await FileSystem.deleteAsync(uri);
      }
    } catch (error) {
      console.error('Error deleting file:', error);
    }
  }

  /**
   * Get file size
   */
  static async getFileSize(uri: string): Promise<number> {
    try {
      const info = await FileSystem.getInfoAsync(uri);
      return info.exists && 'size' in info ? info.size : 0;
    } catch (error) {
      console.error('Error getting file size:', error);
      return 0;
    }
  }

  /**
   * Check if file exists
   */
  static async fileExists(uri: string): Promise<boolean> {
    try {
      const info = await FileSystem.getInfoAsync(uri);
      return info.exists;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get total storage used
   */
  static async getTotalStorageUsed(): Promise<number> {
    let total = 0;

    const dirs = [this.IMAGES_DIR, this.AUDIO_DIR, this.CANVAS_DIR];

    for (const dir of dirs) {
      try {
        const files = await FileSystem.readDirectoryAsync(dir);
        for (const file of files) {
          const uri = `${dir}${file}`;
          total += await this.getFileSize(uri);
        }
      } catch (error) {
        console.error(`Error reading directory ${dir}:`, error);
      }
    }

    return total;
  }

  /**
   * Clean up orphaned files (files not in database)
   */
  static async cleanupOrphanedFiles(validPaths: Set<string>): Promise<number> {
    let deletedCount = 0;

    const dirs = [this.IMAGES_DIR, this.AUDIO_DIR, this.CANVAS_DIR];

    for (const dir of dirs) {
      try {
        const files = await FileSystem.readDirectoryAsync(dir);
        for (const file of files) {
          const uri = `${dir}${file}`;
          if (!validPaths.has(uri)) {
            await this.deleteFile(uri);
            deletedCount++;
          }
        }
      } catch (error) {
        console.error(`Error cleaning directory ${dir}:`, error);
      }
    }

    return deletedCount;
  }

  /**
   * Format file size for display
   */
  static formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';

    const units = ['B', 'KB', 'MB', 'GB'];
    const k = 1024;
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${units[i]}`;
  }

  /**
   * Generate unique filename
   */
  static generateFilename(extension: string): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 9);
    return `${timestamp}_${random}.${extension}`;
  }
}

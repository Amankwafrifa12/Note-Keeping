import { v4 as uuidv4 } from 'uuid';
import { getDatabase, executeQuery, executeSelect, executeSelectOne } from '@core/database';
import { Folder, CreateFolderInput, UpdateFolderInput } from '@data/models';

export class FolderRepository {
  /**
   * Create a new folder
   */
  static async create(input: CreateFolderInput): Promise<Folder> {
    const db = getDatabase();
    const now = Date.now();
    
    const folder: Folder = {
      id: uuidv4(),
      name: input.name,
      parentId: input.parentId || null,
      icon: input.icon || 'folder',
      color: input.color || '#667eea',
      position: input.position ?? await this.getNextPosition(input.parentId),
      createdAt: now,
      updatedAt: now,
    };

    await executeQuery(
      `INSERT INTO folders (id, name, parent_id, icon, color, position, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [folder.id, folder.name, folder.parentId, folder.icon, folder.color, folder.position, folder.createdAt, folder.updatedAt]
    );

    return folder;
  }

  /**
   * Get folder by ID
   */
  static async findById(id: string): Promise<Folder | null> {
    const result = await executeSelectOne<any>(
      `SELECT 
        id, name, parent_id as parentId, icon, color, position, 
        created_at as createdAt, updated_at as updatedAt,
        (SELECT COUNT(*) FROM notes WHERE folder_id = folders.id AND is_archived = 0) as noteCount
       FROM folders WHERE id = ?`,
      [id]
    );

    return result;
  }

  /**
   * Get all root folders (no parent)
   */
  static async findRoots(): Promise<Folder[]> {
    return await executeSelect<Folder>(
      `SELECT 
        id, name, parent_id as parentId, icon, color, position, 
        created_at as createdAt, updated_at as updatedAt,
        (SELECT COUNT(*) FROM notes WHERE folder_id = folders.id AND is_archived = 0) as noteCount
       FROM folders 
       WHERE parent_id IS NULL 
       ORDER BY position ASC, name ASC`
    );
  }

  /**
   * Get children of a folder
   */
  static async findChildren(parentId: string): Promise<Folder[]> {
    return await executeSelect<Folder>(
      `SELECT 
        id, name, parent_id as parentId, icon, color, position, 
        created_at as createdAt, updated_at as updatedAt,
        (SELECT COUNT(*) FROM notes WHERE folder_id = folders.id AND is_archived = 0) as noteCount
       FROM folders 
       WHERE parent_id = ? 
       ORDER BY position ASC, name ASC`,
      [parentId]
    );
  }

  /**
   * Get folder tree (recursive structure)
   */
  static async getFolderTree(): Promise<Folder[]> {
    const allFolders = await executeSelect<Folder>(
      `SELECT 
        id, name, parent_id as parentId, icon, color, position, 
        created_at as createdAt, updated_at as updatedAt,
        (SELECT COUNT(*) FROM notes WHERE folder_id = folders.id AND is_archived = 0) as noteCount
       FROM folders 
       ORDER BY position ASC, name ASC`
    );

    // Build tree structure
    const folderMap = new Map<string, Folder>();
    const rootFolders: Folder[] = [];

    // First pass: create map
    allFolders.forEach(folder => {
      folderMap.set(folder.id, { ...folder, children: [] });
    });

    // Second pass: build tree
    allFolders.forEach(folder => {
      const node = folderMap.get(folder.id)!;
      if (folder.parentId) {
        const parent = folderMap.get(folder.parentId);
        if (parent) {
          parent.children = parent.children || [];
          parent.children.push(node);
        }
      } else {
        rootFolders.push(node);
      }
    });

    return rootFolders;
  }

  /**
   * Update folder
   */
  static async update(input: UpdateFolderInput): Promise<Folder> {
    const existing = await this.findById(input.id);
    if (!existing) {
      throw new Error(`Folder ${input.id} not found`);
    }

    const updates: string[] = [];
    const values: any[] = [];

    if (input.name !== undefined) {
      updates.push('name = ?');
      values.push(input.name);
    }
    if (input.icon !== undefined) {
      updates.push('icon = ?');
      values.push(input.icon);
    }
    if (input.color !== undefined) {
      updates.push('color = ?');
      values.push(input.color);
    }
    if (input.position !== undefined) {
      updates.push('position = ?');
      values.push(input.position);
    }

    if (updates.length === 0) {
      return existing;
    }

    updates.push('updated_at = ?');
    values.push(Date.now());
    values.push(input.id);

    await executeQuery(
      `UPDATE folders SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    return (await this.findById(input.id))!;
  }

  /**
   * Delete folder and all its contents
   */
  static async delete(id: string): Promise<void> {
    await executeQuery('DELETE FROM folders WHERE id = ?', [id]);
  }

  /**
   * Move folder to new parent
   */
  static async move(folderId: string, newParentId: string | null): Promise<void> {
    // Prevent circular references
    if (newParentId) {
      const isDescendant = await this.isDescendantOf(newParentId, folderId);
      if (isDescendant) {
        throw new Error('Cannot move folder to its own descendant');
      }
    }

    await executeQuery(
      'UPDATE folders SET parent_id = ?, updated_at = ? WHERE id = ?',
      [newParentId, Date.now(), folderId]
    );
  }

  /**
   * Search folders by name
   */
  static async search(query: string): Promise<Folder[]> {
    return await executeSelect<Folder>(
      `SELECT 
        id, name, parent_id as parentId, icon, color, position, 
        created_at as createdAt, updated_at as updatedAt,
        (SELECT COUNT(*) FROM notes WHERE folder_id = folders.id AND is_archived = 0) as noteCount
       FROM folders 
       WHERE name LIKE ? 
       ORDER BY name ASC`,
      [`%${query}%`]
    );
  }

  /**
   * Get folder breadcrumb path
   */
  static async getBreadcrumb(folderId: string): Promise<Folder[]> {
    const breadcrumb: Folder[] = [];
    let currentId: string | null = folderId;

    while (currentId) {
      const folder = await this.findById(currentId);
      if (!folder) break;
      breadcrumb.unshift(folder);
      currentId = folder.parentId;
    }

    return breadcrumb;
  }

  /**
   * Helper: Check if folder A is a descendant of folder B
   */
  private static async isDescendantOf(folderId: string, ancestorId: string): Promise<boolean> {
    let currentId: string | null = folderId;

    while (currentId) {
      if (currentId === ancestorId) return true;
      const folder = await this.findById(currentId);
      if (!folder) break;
      currentId = folder.parentId;
    }

    return false;
  }

  /**
   * Helper: Get next position for folder
   */
  private static async getNextPosition(parentId?: string | null): Promise<number> {
    const result = await executeSelectOne<{ maxPos: number }>(
      'SELECT COALESCE(MAX(position), -1) + 1 as maxPos FROM folders WHERE parent_id IS ?',
      [parentId || null]
    );
    return result?.maxPos || 0;
  }
}

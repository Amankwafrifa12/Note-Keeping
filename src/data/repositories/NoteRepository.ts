import { v4 as uuidv4 } from 'uuid';
import { getDatabase, executeQuery, executeSelect, executeSelectOne, executeTransaction } from '@core/database';
import { Note, CreateNoteInput, UpdateNoteInput, RichTextContent } from '@data/models';

export class NoteRepository {
  /**
   * Create a new note
   */
  static async create(input: CreateNoteInput): Promise<Note> {
    const now = Date.now();
    
    const note: Note = {
      id: uuidv4(),
      folderId: input.folderId,
      title: input.title,
      content: input.content || null,
      noteType: input.noteType || 'text',
      isPinned: false,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };

    await executeQuery(
      `INSERT INTO notes (id, folder_id, title, content, note_type, is_pinned, is_archived, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        note.id,
        note.folderId,
        note.title,
        note.content ? JSON.stringify(note.content) : null,
        note.noteType,
        note.isPinned ? 1 : 0,
        note.isArchived ? 1 : 0,
        note.createdAt,
        note.updatedAt,
      ]
    );

    return note;
  }

  /**
   * Get note by ID with all relations
   */
  static async findById(id: string, includeRelations = true): Promise<Note | null> {
    const result = await executeSelectOne<any>(
      `SELECT 
        id, folder_id as folderId, title, content, note_type as noteType,
        is_pinned as isPinned, is_archived as isArchived,
        created_at as createdAt, updated_at as updatedAt
       FROM notes WHERE id = ?`,
      [id]
    );

    if (!result) return null;

    const note: Note = {
      ...result,
      isPinned: Boolean(result.isPinned),
      isArchived: Boolean(result.isArchived),
      content: result.content ? JSON.parse(result.content) : null,
    };

    if (includeRelations) {
      // Load tags
      note.tags = await executeSelect(
        `SELECT t.id, t.name, t.color, t.created_at as createdAt
         FROM tags t
         JOIN note_tags nt ON t.id = nt.tag_id
         WHERE nt.note_id = ?`,
        [id]
      );

      // Load attachments
      note.attachments = await executeSelect(
        `SELECT 
          id, note_id as noteId, file_type as fileType, file_path as filePath,
          file_size as fileSize, duration, thumbnail_path as thumbnailPath,
          created_at as createdAt
         FROM attachments WHERE note_id = ?
         ORDER BY created_at ASC`,
        [id]
      );

      // Load list items if checklist
      if (note.noteType === 'checklist') {
        note.listItems = await executeSelect(
          `SELECT 
            id, note_id as noteId, content, quantity, unit, item_name as itemName,
            price, is_completed as isCompleted, position,
            created_at as createdAt, updated_at as updatedAt
           FROM list_items WHERE note_id = ?
           ORDER BY position ASC`,
          [id]
        );
      }
    }

    return note;
  }

  /**
   * Get all notes in a folder
   */
  static async findByFolder(folderId: string, includeArchived = false): Promise<Note[]> {
    const query = `
      SELECT 
        id, folder_id as folderId, title, content, note_type as noteType,
        is_pinned as isPinned, is_archived as isArchived,
        created_at as createdAt, updated_at as updatedAt
      FROM notes 
      WHERE folder_id = ? ${includeArchived ? '' : 'AND is_archived = 0'}
      ORDER BY is_pinned DESC, updated_at DESC
    `;

    const results = await executeSelect<any>(query, [folderId]);

    return results.map(r => ({
      ...r,
      isPinned: Boolean(r.isPinned),
      isArchived: Boolean(r.isArchived),
      content: r.content ? JSON.parse(r.content) : null,
    }));
  }

  /**
   * Get all pinned notes
   */
  static async findPinned(): Promise<Note[]> {
    const results = await executeSelect<any>(
      `SELECT 
        id, folder_id as folderId, title, content, note_type as noteType,
        is_pinned as isPinned, is_archived as isArchived,
        created_at as createdAt, updated_at as updatedAt
       FROM notes 
       WHERE is_pinned = 1 AND is_archived = 0
       ORDER BY updated_at DESC`
    );

    return results.map(r => ({
      ...r,
      isPinned: true,
      isArchived: false,
      content: r.content ? JSON.parse(r.content) : null,
    }));
  }

  /**
   * Get recently updated notes
   */
  static async findRecent(limit = 20): Promise<Note[]> {
    const results = await executeSelect<any>(
      `SELECT 
        id, folder_id as folderId, title, content, note_type as noteType,
        is_pinned as isPinned, is_archived as isArchived,
        created_at as createdAt, updated_at as updatedAt
       FROM notes 
       WHERE is_archived = 0
       ORDER BY updated_at DESC
       LIMIT ?`,
      [limit]
    );

    return results.map(r => ({
      ...r,
      isPinned: Boolean(r.isPinned),
      isArchived: Boolean(r.isArchived),
      content: r.content ? JSON.parse(r.content) : null,
    }));
  }

  /**
   * Update note
   */
  static async update(input: UpdateNoteInput): Promise<Note> {
    const existing = await this.findById(input.id, false);
    if (!existing) {
      throw new Error(`Note ${input.id} not found`);
    }

    const updates: string[] = [];
    const values: any[] = [];

    if (input.title !== undefined) {
      updates.push('title = ?');
      values.push(input.title);
    }
    if (input.content !== undefined) {
      updates.push('content = ?');
      values.push(input.content ? JSON.stringify(input.content) : null);
    }
    if (input.isPinned !== undefined) {
      updates.push('is_pinned = ?');
      values.push(input.isPinned ? 1 : 0);
    }
    if (input.isArchived !== undefined) {
      updates.push('is_archived = ?');
      values.push(input.isArchived ? 1 : 0);
    }
    if (input.folderId !== undefined) {
      updates.push('folder_id = ?');
      values.push(input.folderId);
    }

    if (updates.length === 0) {
      return existing;
    }

    updates.push('updated_at = ?');
    values.push(Date.now());
    values.push(input.id);

    await executeQuery(
      `UPDATE notes SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    return (await this.findById(input.id))!;
  }

  /**
   * Delete note
   */
  static async delete(id: string): Promise<void> {
    await executeQuery('DELETE FROM notes WHERE id = ?', [id]);
  }

  /**
   * Search notes by title and content
   */
  static async search(query: string): Promise<Note[]> {
    const results = await executeSelect<any>(
      `SELECT 
        id, folder_id as folderId, title, content, note_type as noteType,
        is_pinned as isPinned, is_archived as isArchived,
        created_at as createdAt, updated_at as updatedAt
       FROM notes 
       WHERE (title LIKE ? OR content LIKE ?) AND is_archived = 0
       ORDER BY updated_at DESC
       LIMIT 50`,
      [`%${query}%`, `%${query}%`]
    );

    return results.map(r => ({
      ...r,
      isPinned: Boolean(r.isPinned),
      isArchived: Boolean(r.isArchived),
      content: r.content ? JSON.parse(r.content) : null,
    }));
  }

  /**
   * Add tag to note
   */
  static async addTag(noteId: string, tagId: string): Promise<void> {
    try {
      await executeQuery(
        'INSERT INTO note_tags (note_id, tag_id) VALUES (?, ?)',
        [noteId, tagId]
      );
    } catch (error) {
      // Ignore duplicate key errors
      if (!String(error).includes('UNIQUE constraint')) {
        throw error;
      }
    }
  }

  /**
   * Remove tag from note
   */
  static async removeTag(noteId: string, tagId: string): Promise<void> {
    await executeQuery(
      'DELETE FROM note_tags WHERE note_id = ? AND tag_id = ?',
      [noteId, tagId]
    );
  }

  /**
   * Get notes by tag
   */
  static async findByTag(tagId: string): Promise<Note[]> {
    const results = await executeSelect<any>(
      `SELECT 
        n.id, n.folder_id as folderId, n.title, n.content, n.note_type as noteType,
        n.is_pinned as isPinned, n.is_archived as isArchived,
        n.created_at as createdAt, n.updated_at as updatedAt
       FROM notes n
       JOIN note_tags nt ON n.id = nt.note_id
       WHERE nt.tag_id = ? AND n.is_archived = 0
       ORDER BY n.updated_at DESC`,
      [tagId]
    );

    return results.map(r => ({
      ...r,
      isPinned: Boolean(r.isPinned),
      isArchived: Boolean(r.isArchived),
      content: r.content ? JSON.parse(r.content) : null,
    }));
  }

  /**
   * Duplicate note
   */
  static async duplicate(id: string): Promise<Note> {
    const original = await this.findById(id, true);
    if (!original) {
      throw new Error(`Note ${id} not found`);
    }

    const duplicate = await this.create({
      folderId: original.folderId,
      title: `${original.title} (Copy)`,
      content: original.content || undefined,
      noteType: original.noteType,
    });

    // Copy tags
    if (original.tags) {
      for (const tag of original.tags) {
        await this.addTag(duplicate.id, tag.id);
      }
    }

    return duplicate;
  }
}

import { v4 as uuidv4 } from 'uuid';
import { executeQuery, executeSelect, executeSelectOne } from '@core/database';
import { Attachment, CreateAttachmentInput, AttachmentType } from '@data/models';

export class AttachmentRepository {
  /**
   * Create a new attachment
   */
  static async create(input: CreateAttachmentInput): Promise<Attachment> {
    const attachment: Attachment = {
      id: uuidv4(),
      noteId: input.noteId,
      fileType: input.fileType,
      filePath: input.filePath,
      fileSize: input.fileSize,
      duration: input.duration,
      thumbnailPath: input.thumbnailPath,
      createdAt: Date.now(),
    };

    await executeQuery(
      `INSERT INTO attachments (id, note_id, file_type, file_path, file_size, duration, thumbnail_path, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        attachment.id,
        attachment.noteId,
        attachment.fileType,
        attachment.filePath,
        attachment.fileSize,
        attachment.duration || null,
        attachment.thumbnailPath || null,
        attachment.createdAt,
      ]
    );

    return attachment;
  }

  /**
   * Get attachment by ID
   */
  static async findById(id: string): Promise<Attachment | null> {
    return await executeSelectOne<Attachment>(
      `SELECT 
        id, note_id as noteId, file_type as fileType, file_path as filePath,
        file_size as fileSize, duration, thumbnail_path as thumbnailPath,
        created_at as createdAt
       FROM attachments WHERE id = ?`,
      [id]
    );
  }

  /**
   * Get all attachments for a note
   */
  static async findByNote(noteId: string): Promise<Attachment[]> {
    return await executeSelect<Attachment>(
      `SELECT 
        id, note_id as noteId, file_type as fileType, file_path as filePath,
        file_size as fileSize, duration, thumbnail_path as thumbnailPath,
        created_at as createdAt
       FROM attachments 
       WHERE note_id = ?
       ORDER BY created_at ASC`,
      [noteId]
    );
  }

  /**
   * Get attachments by type
   */
  static async findByType(noteId: string, fileType: AttachmentType): Promise<Attachment[]> {
    return await executeSelect<Attachment>(
      `SELECT 
        id, note_id as noteId, file_type as fileType, file_path as filePath,
        file_size as fileSize, duration, thumbnail_path as thumbnailPath,
        created_at as createdAt
       FROM attachments 
       WHERE note_id = ? AND file_type = ?
       ORDER BY created_at ASC`,
      [noteId, fileType]
    );
  }

  /**
   * Delete attachment
   */
  static async delete(id: string): Promise<void> {
    await executeQuery('DELETE FROM attachments WHERE id = ?', [id]);
  }

  /**
   * Delete all attachments for a note
   */
  static async deleteByNote(noteId: string): Promise<number> {
    const result = await executeQuery(
      'DELETE FROM attachments WHERE note_id = ?',
      [noteId]
    );

    return result.changes;
  }

  /**
   * Get total storage used by attachments
   */
  static async getTotalStorage(): Promise<number> {
    const result = await executeSelectOne<{ total: number }>(
      'SELECT COALESCE(SUM(file_size), 0) as total FROM attachments'
    );

    return result?.total || 0;
  }

  /**
   * Get storage used by note
   */
  static async getStorageByNote(noteId: string): Promise<number> {
    const result = await executeSelectOne<{ total: number }>(
      'SELECT COALESCE(SUM(file_size), 0) as total FROM attachments WHERE note_id = ?',
      [noteId]
    );

    return result?.total || 0;
  }

  /**
   * Get attachment count by type
   */
  static async getCountByType(): Promise<Record<AttachmentType, number>> {
    const results = await executeSelect<{ fileType: AttachmentType; count: number }>(
      `SELECT file_type as fileType, COUNT(*) as count 
       FROM attachments 
       GROUP BY file_type`
    );

    const counts: Record<AttachmentType, number> = {
      image: 0,
      audio: 0,
      canvas: 0,
    };

    results.forEach(r => {
      counts[r.fileType] = r.count;
    });

    return counts;
  }
}

import { v4 as uuidv4 } from 'uuid';
import { executeQuery, executeSelect, executeSelectOne } from '@core/database';
import { Tag, CreateTagInput, UpdateTagInput } from '@data/models';

export class TagRepository {
  /**
   * Create a new tag
   */
  static async create(input: CreateTagInput): Promise<Tag> {
    const existing = await this.findByName(input.name);
    if (existing) {
      return existing;
    }

    const tag: Tag = {
      id: uuidv4(),
      name: input.name.trim(),
      color: input.color || this.getRandomColor(),
      createdAt: Date.now(),
    };

    await executeQuery(
      'INSERT INTO tags (id, name, color, created_at) VALUES (?, ?, ?, ?)',
      [tag.id, tag.name, tag.color, tag.createdAt]
    );

    return tag;
  }

  /**
   * Get tag by ID
   */
  static async findById(id: string): Promise<Tag | null> {
    const result = await executeSelectOne<any>(
      `SELECT 
        id, name, color, created_at as createdAt,
        (SELECT COUNT(*) FROM note_tags WHERE tag_id = tags.id) as noteCount
       FROM tags WHERE id = ?`,
      [id]
    );

    return result;
  }

  /**
   * Get tag by name
   */
  static async findByName(name: string): Promise<Tag | null> {
    const result = await executeSelectOne<any>(
      `SELECT 
        id, name, color, created_at as createdAt,
        (SELECT COUNT(*) FROM note_tags WHERE tag_id = tags.id) as noteCount
       FROM tags WHERE LOWER(name) = LOWER(?)`,
      [name.trim()]
    );

    return result;
  }

  /**
   * Get all tags
   */
  static async findAll(): Promise<Tag[]> {
    return await executeSelect<Tag>(
      `SELECT 
        id, name, color, created_at as createdAt,
        (SELECT COUNT(*) FROM note_tags WHERE tag_id = tags.id) as noteCount
       FROM tags 
       ORDER BY name ASC`
    );
  }

  /**
   * Get popular tags (most used)
   */
  static async findPopular(limit = 10): Promise<Tag[]> {
    return await executeSelect<Tag>(
      `SELECT 
        t.id, t.name, t.color, t.created_at as createdAt,
        COUNT(nt.note_id) as noteCount
       FROM tags t
       LEFT JOIN note_tags nt ON t.id = nt.tag_id
       GROUP BY t.id
       HAVING noteCount > 0
       ORDER BY noteCount DESC, t.name ASC
       LIMIT ?`,
      [limit]
    );
  }

  /**
   * Update tag
   */
  static async update(input: UpdateTagInput): Promise<Tag> {
    const existing = await this.findById(input.id);
    if (!existing) {
      throw new Error(`Tag ${input.id} not found`);
    }

    const updates: string[] = [];
    const values: any[] = [];

    if (input.name !== undefined) {
      updates.push('name = ?');
      values.push(input.name.trim());
    }
    if (input.color !== undefined) {
      updates.push('color = ?');
      values.push(input.color);
    }

    if (updates.length === 0) {
      return existing;
    }

    values.push(input.id);

    await executeQuery(
      `UPDATE tags SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    return (await this.findById(input.id))!;
  }

  /**
   * Delete tag
   */
  static async delete(id: string): Promise<void> {
    await executeQuery('DELETE FROM tags WHERE id = ?', [id]);
  }

  /**
   * Search tags by name
   */
  static async search(query: string): Promise<Tag[]> {
    return await executeSelect<Tag>(
      `SELECT 
        id, name, color, created_at as createdAt,
        (SELECT COUNT(*) FROM note_tags WHERE tag_id = tags.id) as noteCount
       FROM tags 
       WHERE name LIKE ?
       ORDER BY name ASC`,
      [`%${query}%`]
    );
  }

  /**
   * Get or create tag by name
   */
  static async getOrCreate(name: string, color?: string): Promise<Tag> {
    const existing = await this.findByName(name);
    if (existing) {
      return existing;
    }

    return await this.create({ name, color });
  }

  /**
   * Clean up unused tags
   */
  static async deleteUnused(): Promise<number> {
    const result = await executeQuery(
      `DELETE FROM tags 
       WHERE id NOT IN (SELECT DISTINCT tag_id FROM note_tags)`
    );

    return result.changes;
  }

  /**
   * Helper: Get random color for new tags
   */
  private static getRandomColor(): string {
    const colors = [
      '#667eea', // Purple
      '#f093fb', // Pink
      '#4facfe', // Blue
      '#43e97b', // Green
      '#fa709a', // Rose
      '#feca57', // Yellow
      '#ff6348', // Red
      '#00d2d3', // Teal
      '#ff9ff3', // Magenta
      '#54a0ff', // Sky blue
    ];

    return colors[Math.floor(Math.random() * colors.length)];
  }
}

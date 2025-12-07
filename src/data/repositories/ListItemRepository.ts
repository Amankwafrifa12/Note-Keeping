import { v4 as uuidv4 } from 'uuid';
import { executeQuery, executeSelect, executeSelectOne } from '@core/database';
import { ListItem, CreateListItemInput, UpdateListItemInput, BudgetSummary } from '@data/models';
import { SmartItemParser } from '@core/parsers/SmartItemParser';

export class ListItemRepository {
  /**
   * Create a new list item with smart parsing
   */
  static async create(input: CreateListItemInput): Promise<ListItem> {
    const now = Date.now();
    const parsed = SmartItemParser.parse(input.content);

    const item: ListItem = {
      id: uuidv4(),
      noteId: input.noteId,
      content: input.content,
      quantity: parsed.quantity || null,
      unit: parsed.unit || null,
      itemName: parsed.itemName,
      price: parsed.price || null,
      isCompleted: false,
      position: input.position ?? await this.getNextPosition(input.noteId),
      createdAt: now,
      updatedAt: now,
    };

    await executeQuery(
      `INSERT INTO list_items (id, note_id, content, quantity, unit, item_name, price, is_completed, position, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        item.noteId,
        item.content,
        item.quantity,
        item.unit,
        item.itemName,
        item.price,
        item.isCompleted ? 1 : 0,
        item.position,
        item.createdAt,
        item.updatedAt,
      ]
    );

    return item;
  }

  /**
   * Get item by ID
   */
  static async findById(id: string): Promise<ListItem | null> {
    const result = await executeSelectOne<any>(
      `SELECT 
        id, note_id as noteId, content, quantity, unit, item_name as itemName,
        price, is_completed as isCompleted, position,
        created_at as createdAt, updated_at as updatedAt
       FROM list_items WHERE id = ?`,
      [id]
    );

    if (!result) return null;

    return {
      ...result,
      isCompleted: Boolean(result.isCompleted),
    };
  }

  /**
   * Get all items for a note
   */
  static async findByNote(noteId: string): Promise<ListItem[]> {
    const results = await executeSelect<any>(
      `SELECT 
        id, note_id as noteId, content, quantity, unit, item_name as itemName,
        price, is_completed as isCompleted, position,
        created_at as createdAt, updated_at as updatedAt
       FROM list_items 
       WHERE note_id = ?
       ORDER BY position ASC, created_at ASC`,
      [noteId]
    );

    return results.map(r => ({
      ...r,
      isCompleted: Boolean(r.isCompleted),
    }));
  }

  /**
   * Update list item
   */
  static async update(input: UpdateListItemInput): Promise<ListItem> {
    const existing = await this.findById(input.id);
    if (!existing) {
      throw new Error(`ListItem ${input.id} not found`);
    }

    const updates: string[] = [];
    const values: any[] = [];

    // Re-parse if content changed
    if (input.content !== undefined) {
      const parsed = SmartItemParser.parse(input.content);
      updates.push('content = ?', 'quantity = ?', 'unit = ?', 'item_name = ?', 'price = ?');
      values.push(
        input.content,
        parsed.quantity || null,
        parsed.unit || null,
        parsed.itemName,
        parsed.price || null
      );
    } else {
      // Manual field updates
      if (input.quantity !== undefined) {
        updates.push('quantity = ?');
        values.push(input.quantity);
      }
      if (input.unit !== undefined) {
        updates.push('unit = ?');
        values.push(input.unit);
      }
      if (input.itemName !== undefined) {
        updates.push('item_name = ?');
        values.push(input.itemName);
      }
      if (input.price !== undefined) {
        updates.push('price = ?');
        values.push(input.price);
      }
    }

    if (input.isCompleted !== undefined) {
      updates.push('is_completed = ?');
      values.push(input.isCompleted ? 1 : 0);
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
      `UPDATE list_items SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    return (await this.findById(input.id))!;
  }

  /**
   * Toggle item completion
   */
  static async toggleComplete(id: string): Promise<ListItem> {
    const item = await this.findById(id);
    if (!item) {
      throw new Error(`ListItem ${id} not found`);
    }

    return await this.update({
      id,
      isCompleted: !item.isCompleted,
    });
  }

  /**
   * Delete list item
   */
  static async delete(id: string): Promise<void> {
    await executeQuery('DELETE FROM list_items WHERE id = ?', [id]);
  }

  /**
   * Reorder items
   */
  static async reorder(noteId: string, itemIds: string[]): Promise<void> {
    for (let i = 0; i < itemIds.length; i++) {
      await executeQuery(
        'UPDATE list_items SET position = ?, updated_at = ? WHERE id = ? AND note_id = ?',
        [i, Date.now(), itemIds[i], noteId]
      );
    }
  }

  /**
   * Get budget summary for a note
   */
  static async getBudgetSummary(noteId: string): Promise<BudgetSummary> {
    const result = await executeSelectOne<{
      totalItems: number;
      completedItems: number;
      totalPrice: number;
      itemsWithPrice: number;
    }>(
      `SELECT 
        COUNT(*) as totalItems,
        SUM(CASE WHEN is_completed = 1 THEN 1 ELSE 0 END) as completedItems,
        COALESCE(SUM(price), 0) as totalPrice,
        COUNT(CASE WHEN price IS NOT NULL THEN 1 END) as itemsWithPrice
       FROM list_items
       WHERE note_id = ?`,
      [noteId]
    );

    return result || {
      totalItems: 0,
      completedItems: 0,
      totalPrice: 0,
      itemsWithPrice: 0,
    };
  }

  /**
   * Clear all completed items
   */
  static async clearCompleted(noteId: string): Promise<number> {
    const result = await executeQuery(
      'DELETE FROM list_items WHERE note_id = ? AND is_completed = 1',
      [noteId]
    );
    return result.changes;
  }

  /**
   * Mark all items as complete/incomplete
   */
  static async toggleAllComplete(noteId: string, isCompleted: boolean): Promise<void> {
    await executeQuery(
      'UPDATE list_items SET is_completed = ?, updated_at = ? WHERE note_id = ?',
      [isCompleted ? 1 : 0, Date.now(), noteId]
    );
  }

  /**
   * Search items by content
   */
  static async search(noteId: string, query: string): Promise<ListItem[]> {
    const results = await executeSelect<any>(
      `SELECT 
        id, note_id as noteId, content, quantity, unit, item_name as itemName,
        price, is_completed as isCompleted, position,
        created_at as createdAt, updated_at as updatedAt
       FROM list_items 
       WHERE note_id = ? AND (content LIKE ? OR item_name LIKE ?)
       ORDER BY position ASC`,
      [noteId, `%${query}%`, `%${query}%`]
    );

    return results.map(r => ({
      ...r,
      isCompleted: Boolean(r.isCompleted),
    }));
  }

  /**
   * Helper: Get next position for item
   */
  private static async getNextPosition(noteId: string): Promise<number> {
    const result = await executeSelectOne<{ maxPos: number }>(
      'SELECT COALESCE(MAX(position), -1) + 1 as maxPos FROM list_items WHERE note_id = ?',
      [noteId]
    );
    return result?.maxPos || 0;
  }
}

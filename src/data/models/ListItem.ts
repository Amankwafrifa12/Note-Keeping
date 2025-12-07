export interface ListItem {
  id: string;
  noteId: string;
  content: string;
  quantity: number | null;
  unit: string | null;
  itemName: string | null;
  price: number | null;
  isCompleted: boolean;
  position: number;
  createdAt: number;
  updatedAt: number;
}

export interface ParsedItem {
  quantity?: number;
  unit?: string;
  itemName: string;
  price?: number;
}

export interface CreateListItemInput {
  noteId: string;
  content: string;
  position?: number;
}

export interface UpdateListItemInput {
  id: string;
  content?: string;
  quantity?: number | null;
  unit?: string | null;
  itemName?: string | null;
  price?: number | null;
  isCompleted?: boolean;
  position?: number;
}

export interface BudgetSummary {
  totalItems: number;
  completedItems: number;
  totalPrice: number;
  itemsWithPrice: number;
}

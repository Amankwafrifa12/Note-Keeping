export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  icon: string;
  color: string;
  position: number;
  createdAt: number;
  updatedAt: number;
  children?: Folder[];
  noteCount?: number;
}

export interface CreateFolderInput {
  name: string;
  parentId?: string | null;
  icon?: string;
  color?: string;
  position?: number;
}

export interface UpdateFolderInput {
  id: string;
  name?: string;
  icon?: string;
  color?: string;
  position?: number;
}

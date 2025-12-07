export interface Tag {
  id: string;
  name: string;
  color: string;
  createdAt: number;
  noteCount?: number;
}

export interface CreateTagInput {
  name: string;
  color?: string;
}

export interface UpdateTagInput {
  id: string;
  name?: string;
  color?: string;
}

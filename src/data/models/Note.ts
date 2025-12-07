import { Tag } from './Tag';
import { Attachment } from './Attachment';
import { ListItem } from './ListItem';

export type NoteType = 'text' | 'checklist' | 'canvas';

export interface Note {
  id: string;
  folderId: string;
  title: string;
  content: RichTextContent | null;
  noteType: NoteType;
  isPinned: boolean;
  isArchived: boolean;
  createdAt: number;
  updatedAt: number;
  tags?: Tag[];
  attachments?: Attachment[];
  listItems?: ListItem[];
}

export interface RichTextContent {
  ops: Array<{
    insert: string;
    attributes?: {
      bold?: boolean;
      italic?: boolean;
      underline?: boolean;
      strikethrough?: boolean;
      color?: string;
      background?: string;
      size?: number;
    };
  }>;
}

export interface CreateNoteInput {
  folderId: string;
  title: string;
  noteType?: NoteType;
  content?: RichTextContent;
}

export interface UpdateNoteInput {
  id: string;
  title?: string;
  content?: RichTextContent;
  isPinned?: boolean;
  isArchived?: boolean;
  folderId?: string;
}

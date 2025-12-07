export type AttachmentType = 'image' | 'audio' | 'canvas';

export interface Attachment {
  id: string;
  noteId: string;
  fileType: AttachmentType;
  filePath: string;
  fileSize: number;
  duration?: number; // For audio files (seconds)
  thumbnailPath?: string; // For images
  createdAt: number;
}

export interface CreateAttachmentInput {
  noteId: string;
  fileType: AttachmentType;
  filePath: string;
  fileSize: number;
  duration?: number;
  thumbnailPath?: string;
}

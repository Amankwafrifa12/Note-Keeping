import { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
  Home: undefined;
  FolderView: { folderId: string; folderName: string };
  NoteEditor: { noteId?: string; folderId: string; noteType?: 'text' | 'checklist' | 'canvas' };
  Search: undefined;
  Settings: undefined;
  About: undefined;
  Privacy: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}

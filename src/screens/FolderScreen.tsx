import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  RefreshControl,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'expo-linear-gradient';
import { format } from 'date-fns';

import { NoteRepository } from '@data/repositories';
import { Note } from '@data/models';
import { colors, spacing, borderRadius, shadows, typography } from '@theme';
import { RootStackParamList } from '../navigation/types';

type FolderScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'FolderView'>;
type FolderScreenRouteProp = RouteProp<RootStackParamList, 'FolderView'>;

export default function FolderScreen() {
  const navigation = useNavigation<FolderScreenNavigationProp>();
  const route = useRoute<FolderScreenRouteProp>();
  const { folderId, folderName } = route.params;

  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotes = useCallback(async () => {
    try {
      const noteList = await NoteRepository.findByFolder(folderId);
      setNotes(noteList);
    } catch (error) {
      console.error('Error loading notes:', error);
      Alert.alert('Error', 'Failed to load notes');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [folderId]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadNotes();
  };

  const handleCreateNote = () => {
    Alert.alert(
      'New Note',
      'Choose note type:',
      [
        {
          text: 'Text Note',
          onPress: () => navigation.navigate('NoteEditor', { folderId, noteType: 'text' }),
        },
        {
          text: 'Checklist',
          onPress: () => navigation.navigate('NoteEditor', { folderId, noteType: 'checklist' }),
        },
        {
          text: 'Canvas',
          onPress: () => navigation.navigate('NoteEditor', { folderId, noteType: 'canvas' }),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const getNoteIcon = (type: string) => {
    switch (type) {
      case 'checklist':
        return 'checklist';
      case 'canvas':
        return 'brush';
      default:
        return 'note';
    }
  };

  const renderNote = ({ item }: { item: Note }) => (
    <TouchableOpacity
      style={styles.noteCard}
      onPress={() =>
        navigation.navigate('NoteEditor', {
          noteId: item.id,
          folderId: item.folderId,
        })
      }
      activeOpacity={0.7}
    >
      <View style={styles.noteHeader}>
        <View style={styles.noteIcon}>
          <MaterialIcons name={getNoteIcon(item.noteType) as any} size={20} color={colors.primary} />
        </View>
        <View style={styles.noteInfo}>
          <Text style={styles.noteTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.noteDate}>
            {format(item.updatedAt, 'MMM d, yyyy')}
          </Text>
        </View>
        {item.isPinned && (
          <MaterialIcons name="push-pin" size={20} color={colors.warning} />
        )}
      </View>
    </TouchableOpacity>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <MaterialIcons name="note-add" size={80} color={colors.gray300} />
      <Text style={styles.emptyTitle}>No Notes Yet</Text>
      <Text style={styles.emptyText}>
        Create your first note to get started
      </Text>
      <TouchableOpacity style={styles.createButton} onPress={handleCreateNote}>
        <MaterialIcons name="add" size={24} color="#fff" />
        <Text style={styles.createButtonText}>Create Note</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[colors.primary, colors.secondary]}
        style={styles.headerGradient}
      >
        <SafeAreaView edges={['top']}>
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <MaterialIcons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {folderName}
              </Text>
              <Text style={styles.headerSubtitle}>
                {notes.length} {notes.length === 1 ? 'note' : 'notes'}
              </Text>
            </View>
            <TouchableOpacity style={styles.headerButton}>
              <MaterialIcons name="more-vert" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <FlatList
        data={notes}
        renderItem={renderNote}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={!loading ? renderEmpty : null}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={handleCreateNote}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={[colors.primary, colors.secondary]}
          style={styles.fabGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <MaterialIcons name="add" size={28} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>

      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerGradient: {
    paddingBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
  },
  headerTitle: {
    fontSize: typography['2xl'],
    fontWeight: typography.weights.bold,
    color: colors.white,
  },
  headerSubtitle: {
    fontSize: typography.sm,
    color: colors.white,
    opacity: 0.9,
    marginTop: spacing.xs,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: spacing.base,
    flexGrow: 1,
  },
  noteCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    marginBottom: spacing.md,
    ...shadows.base,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  noteIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.gray50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noteInfo: {
    flex: 1,
  },
  noteTitle: {
    fontSize: typography.lg,
    fontWeight: typography.weights.semibold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  noteDate: {
    fontSize: typography.sm,
    color: colors.textLight,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing['5xl'],
  },
  emptyTitle: {
    fontSize: typography['2xl'],
    fontWeight: typography.weights.bold,
    color: colors.text,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptyText: {
    fontSize: typography.base,
    color: colors.textLight,
    textAlign: 'center',
    marginBottom: spacing.xl,
    paddingHorizontal: spacing['2xl'],
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
  },
  createButtonText: {
    fontSize: typography.base,
    fontWeight: typography.weights.semibold,
    color: colors.white,
  },
  fab: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.base,
    width: 64,
    height: 64,
    borderRadius: borderRadius.full,
    ...shadows.lg,
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    borderRadius: borderRadius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

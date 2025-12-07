import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as FileSystem from 'expo-file-system/legacy';
import NoteDetailScreen from './screens/NoteDetailScreen';
import ListDetailScreen from './screens/ListDetailScreen';

type EntryType = 'note' | 'list';

interface ShoppingItem {
  id: string;
  text: string;
  checked: boolean;
}

interface Entry {
  id: string;
  type: EntryType;
  title: string;
  content?: string;
  items: ShoppingItem[];
  createdAt: number;
  updatedAt: number;
}

const DATA_FILE_PATH = `${FileSystem.documentDirectory}shopnote-data.json`;

export default function App() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [activeTab, setActiveTab] = useState<EntryType>('note');
  const [isEditorVisible, setEditorVisible] = useState(false);
  const [mode, setMode] = useState<EntryType>('note');
  const [titleInput, setTitleInput] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [listItemInput, setListItemInput] = useState('');
  const [listDraftItems, setListDraftItems] = useState<ShoppingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [currentScreen, setCurrentScreen] = useState<'main' | 'noteDetail' | 'listDetail'>('main');
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const isHydrated = useRef(false);

  useEffect(() => {
    async function hydrate() {
      try {
        const info = await FileSystem.getInfoAsync(DATA_FILE_PATH);
        if (info.exists) {
          const raw = await FileSystem.readAsStringAsync(DATA_FILE_PATH);
          if (raw) {
            const parsed = JSON.parse(raw) as Entry[];
            setEntries(parsed);
          }
        }
      } catch (error) {
        console.error('Failed to load saved entries', error);
      } finally {
        setLoading(false);
        isHydrated.current = true;
      }
    }

    hydrate();
  }, []);

  useEffect(() => {
    if (!isHydrated.current) {
      return;
    }

    async function persist(data: Entry[]) {
      try {
        await FileSystem.writeAsStringAsync(
          DATA_FILE_PATH,
          JSON.stringify(data),
          { encoding: FileSystem.EncodingType.UTF8 }
        );
      } catch (error) {
        console.error('Failed to save entries', error);
      }
    }

    persist(entries);
  }, [entries]);

  const sortedEntries = useMemo(() => {
    return [...entries].sort((a, b) => b.updatedAt - a.updatedAt);
  }, [entries]);

  const noteEntries = useMemo(() => {
    return sortedEntries.filter((entry) => entry.type === 'note');
  }, [sortedEntries]);

  const listEntries = useMemo(() => {
    return sortedEntries.filter((entry) => entry.type === 'list');
  }, [sortedEntries]);

  const listSummary = useMemo(() => {
    const totalLists = listEntries.length;
    let totalItems = 0;
    let completedItems = 0;

    listEntries.forEach((entry) => {
      totalItems += entry.items.length;
      completedItems += entry.items.filter((item) => item.checked).length;
    });

    return {
      totalLists,
      totalItems,
      completedItems,
      completionRate:
        totalItems === 0 ? 0 : Math.round((completedItems / totalItems) * 100),
    };
  }, [listEntries]);

  const selectedEntry = useMemo(() => {
    if (!selectedEntryId) {
      return null;
    }

    return entries.find((entry) => entry.id === selectedEntryId) ?? null;
  }, [entries, selectedEntryId]);

  useEffect(() => {
    if (selectedEntryId && !selectedEntry) {
      setSelectedEntryId(null);
      setCurrentScreen('main');
    }
  }, [selectedEntryId, selectedEntry]);

  const showModeSwitch = editingId !== null;

  const clearEditorFields = () => {
    setEditingId(null);
    setMode(activeTab);
    setTitleInput('');
    setNoteContent('');
    setListItemInput('');
    setListDraftItems([]);
  };

  const closeEditor = () => {
    setEditorVisible(false);
    clearEditorFields();
  };

  const openEditor = (type: EntryType, entry?: Entry) => {
    if (entry) {
      setEditingId(entry.id);
      setMode(entry.type);
      setTitleInput(entry.title);
      setNoteContent(entry.content ?? '');
      setListDraftItems(entry.type === 'list' ? entry.items.map((item) => ({ ...item })) : []);
      setActiveTab(entry.type);
    } else {
      setActiveTab(type);
      setMode(type);
      setTitleInput('');
      setNoteContent('');
      setListDraftItems([]);
    }

    setListItemInput('');
    setEditorVisible(true);
  };

  const handleTabSelection = useCallback((tab: EntryType) => {
    setActiveTab(tab);
    if (!isEditorVisible && editingId === null) {
      setMode(tab);
    }
  }, [isEditorVisible, editingId]);

  const handleAddDraftItem = () => {
    const trimmed = listItemInput.trim();
    if (!trimmed) {
      return;
    }

    const segments = trimmed
      .split(',')
      .map((segment) => segment.trim())
      .filter((segment) => segment.length > 0);

    if (segments.length === 0) {
      return;
    }

    setListDraftItems((items) => [
      ...items,
      ...segments.map((text, index) => ({
        id: `${Date.now()}-${index}`,
        text,
        checked: false,
      })),
    ]);
    setListItemInput('');
  };

  const handleRemoveDraftItem = (id: string) => {
    setListDraftItems((items) => items.filter((item) => item.id !== id));
  };

  const handleDeleteEntry = (id: string) => {
    Alert.alert('Delete entry?', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => setEntries((items) => items.filter((entry) => entry.id !== id)),
      },
    ]);
  };

  const handleEntryLongPress = (entry: Entry) => {
    Alert.alert(entry.title, 'Choose an action', [
      {
        text: 'Edit',
        onPress: () => openEditor(entry.type, entry),
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => handleDeleteEntry(entry.id),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleSaveEntry = () => {
    const trimmedTitle = titleInput.trim();

    if (!trimmedTitle) {
      Alert.alert(
        mode === 'note' ? 'Note needs a title' : 'List needs a name',
        mode === 'note' 
          ? 'Add a title to help you find this note later.' 
          : 'Give your list a name so you can organize your items.'
      );
      return;
    }

    if (mode === 'note' && !noteContent.trim()) {
      Alert.alert('Empty note', 'Add some content before saving.');
      return;
    }

    let finalListItems = listDraftItems;

    if (mode === 'list') {
      const pendingSegments = listItemInput
        .split(',')
        .map((segment) => segment.trim())
        .filter((segment) => segment.length > 0);

      if (pendingSegments.length > 0) {
        const appendedItems = pendingSegments.map((text, index) => ({
          id: `${Date.now()}-${index}`,
          text,
          checked: false,
        }));
        finalListItems = [...finalListItems, ...appendedItems];
      }

      if (finalListItems.length === 0) {
        Alert.alert('Empty list', 'Add at least one item to your list.');
        return;
      }
    }

    const now = Date.now();

    if (editingId) {
      setEntries((items) =>
        items.map((entry) => {
          if (entry.id !== editingId) {
            return entry;
          }

          return {
            ...entry,
            title: trimmedTitle,
            content: mode === 'note' ? noteContent.trim() : undefined,
            items: mode === 'list' ? finalListItems.map((item) => ({ ...item })) : [],
            updatedAt: now,
          };
        })
      );
    } else {
      const newEntry: Entry = {
        id: now.toString(),
        type: mode,
        title: trimmedTitle,
        content: mode === 'note' ? noteContent.trim() : undefined,
        items: mode === 'list' ? finalListItems.map((item) => ({ ...item })) : [],
        createdAt: now,
        updatedAt: now,
      };

      setEntries((items) => [newEntry, ...items]);
    }

    setListDraftItems([]);
    setListItemInput('');
    closeEditor();
  };

  const toggleListItem = (entryId: string, itemId: string) => {
    setEntries((items) =>
      items.map((entry) => {
        if (entry.id !== entryId) {
          return entry;
        }

        return {
          ...entry,
          updatedAt: Date.now(),
          items: entry.items.map((item) =>
            item.id === itemId ? { ...item, checked: !item.checked } : item
          ),
        };
      })
    );
  };

  const handleCardMenu = (entry: Entry) => {
    Alert.alert(
      entry.type === 'note' ? 'Note Options' : 'List Options',
      undefined,
      [
        {
          text: 'Edit',
          onPress: () => openEditor(entry.type, entry),
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => handleDeleteEntry(entry.id),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  const swipeResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gestureState) => {
          if (isEditorVisible) {
            return false;
          }

          const { dx, dy } = gestureState;
          return Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 12;
        },
        onPanResponderRelease: (_, gestureState) => {
          const { dx, vx } = gestureState;
          const velocityThreshold = 0.2;
          const distanceThreshold = 60;

          if (dx > distanceThreshold && vx > velocityThreshold) {
            handleTabSelection('note');
          } else if (dx < -distanceThreshold && vx < -velocityThreshold) {
            handleTabSelection('list');
          }
        },
      }),
    [handleTabSelection, isEditorVisible]
  );

  const handleNoteEdit = (id: string, title: string, content: string) => {
    setEntries((items) =>
      items.map((entry) =>
        entry.id === id
          ? { ...entry, title, content, updatedAt: Date.now() }
          : entry
      )
    );
  };

  const handleListEdit = (id: string, title: string, items: ShoppingItem[]) => {
    setEntries((prevEntries) =>
      prevEntries.map((entry) =>
        entry.id === id
          ? { ...entry, title, items, updatedAt: Date.now() }
          : entry
      )
    );
  };

  const renderNoteCard = ({ item }: { item: Entry }) => (
    <TouchableOpacity
      style={styles.entryCard}
      activeOpacity={0.85}
      onPress={() => {
        setSelectedEntryId(item.id);
        setCurrentScreen('noteDetail');
      }}
    >
      <View style={styles.entryHeader}>
        <Text style={styles.entryTitle}>{item.title}</Text>
        <View style={styles.cardActions}>
          <View style={[styles.badge, styles.badgeNote]}>
            <Text style={styles.badgeText}>NOTE</Text>
          </View>
          <TouchableOpacity
            style={styles.menuDots}
            onPress={() => handleCardMenu(item)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.menuDotsText}>⋮</Text>
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.noteSnippet} numberOfLines={4}>
        {item.content ?? ''}
      </Text>
      <Text style={styles.timestamp}>Updated {new Date(item.updatedAt).toLocaleString()}</Text>
    </TouchableOpacity>
  );

  const renderListCard = ({ item }: { item: Entry }) => {
    const total = item.items.length;
    const completed = item.items.filter((listItem) => listItem.checked).length;
    const completionPercent = total === 0 ? 0 : Math.round((completed / total) * 100);
    const previewItems = item.items.slice(0, 4);
    const hasMore = item.items.length > previewItems.length;

    return (
      <TouchableOpacity
        style={styles.entryCard}
        activeOpacity={0.85}
        onPress={() => {
          setSelectedEntryId(item.id);
          setCurrentScreen('listDetail');
        }}
      >
        <View style={styles.entryHeader}>
          <Text style={styles.entryTitle}>{item.title}</Text>
          <View style={styles.cardActions}>
            <View style={[styles.badge, styles.badgeList]}>
              <Text style={styles.badgeText}>LIST</Text>
            </View>
            <TouchableOpacity
              style={styles.menuDots}
              onPress={() => handleCardMenu(item)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.menuDotsText}>⋮</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.listProgressRow}>
          <Text style={styles.progressText}>{completed}/{total} items done</Text>
          <Text style={styles.progressPercent}>{completionPercent}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${completionPercent}%` }]} />
        </View>

        <View style={styles.listItemsPreview}>
          {previewItems.map((listItem) => (
            <View
              key={listItem.id}
              style={styles.listPreviewRow}
            >
              <View
                style={[
                  styles.checkbox,
                  listItem.checked ? styles.checkboxChecked : styles.checkboxEmpty,
                ]}
              />
              <Text
                style={[
                  styles.listItemText,
                  listItem.checked && styles.listItemTextChecked,
                ]}
                numberOfLines={1}
              >
                {listItem.text}
              </Text>
            </View>
          ))}
          {hasMore && (
            <Text style={styles.moreItemsText}>
              +{item.items.length - previewItems.length} more item
              {item.items.length - previewItems.length === 1 ? '' : 's'}
            </Text>
          )}
        </View>

        <Text style={styles.timestamp}>Updated {new Date(item.updatedAt).toLocaleString()}</Text>
      </TouchableOpacity>
    );
  };

  const NotesHeader = () => {
    return (
      <View style={styles.notesHeaderWrapper}>
        <TouchableOpacity
          style={styles.createCard}
          onPress={() => openEditor('note')}
          activeOpacity={0.9}
        >
          <View style={styles.createCardContent}>
            <View style={styles.createIconCircle}>
              <Text style={styles.createIcon}>✏️</Text>
            </View>
            <View style={styles.createTextBlock}>
              <Text style={styles.createTitle}>Create a note</Text>
              <Text style={styles.createSubtitle}>Capture ideas, reminders, and more</Text>
            </View>
          </View>
        </TouchableOpacity>

        {noteEntries.length > 0 && (
          <Text style={styles.sectionLabel}>Recent notes</Text>
        )}
      </View>
    );
  };

  const ListsHeader = () => (
    <View>
      <TouchableOpacity
        style={styles.createCard}
        onPress={() => openEditor('list')}
        activeOpacity={0.9}
      >
        <View style={styles.createCardContent}>
          <View style={styles.createIconCircle}>
            <Text style={styles.createIcon}>📝</Text>
          </View>
          <View style={styles.createTextBlock}>
            <Text style={styles.createTitle}>Create a list</Text>
            <Text style={styles.createSubtitle}>Organize shopping, tasks, and plans</Text>
          </View>
        </View>
      </TouchableOpacity>

      {listEntries.length > 0 && (
        <View style={styles.listSummaryCard}>
          <Text style={styles.listSummaryTitle}>Your progress</Text>
          <View style={styles.summaryRow}>
        <View style={styles.summaryColumn}>
          <Text style={styles.summaryMetric}>{listSummary.totalLists}</Text>
          <Text style={styles.summaryLabel}>Lists</Text>
        </View>
        <View style={styles.summaryColumn}>
          <Text style={styles.summaryMetric}>{listSummary.totalItems}</Text>
          <Text style={styles.summaryLabel}>Items</Text>
        </View>
        <View style={styles.summaryColumn}>
          <Text style={styles.summaryMetric}>{listSummary.completedItems}</Text>
          <Text style={styles.summaryLabel}>Checked</Text>
        </View>
      </View>
      <View style={styles.overallProgressTrack}>
        <View style={[styles.overallProgressFill, { width: `${listSummary.completionRate}%` }]} />
      </View>
      <Text style={styles.overallProgressLabel}>
        {listSummary.completionRate}% of items completed
      </Text>
        </View>
      )}

      {listEntries.length > 0 && (
        <Text style={styles.sectionLabel}>Your lists</Text>
      )}
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>{activeTab === 'note' ? '📝' : '✓'}</Text>
      <Text style={styles.emptyTitle}>
        {activeTab === 'note' ? 'No notes yet' : 'No lists yet'}
      </Text>
      <Text style={styles.emptySubtitle}>
        {activeTab === 'note'
          ? 'Tap the card above to create your first note.'
          : 'Tap the card above to create your first list.'}
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#667eea" />
        <Text style={styles.loadingText}>Loading your notebooks</Text>
        <StatusBar style="dark" hidden={false} />
      </View>
    );
  }

  if (currentScreen === 'noteDetail' && selectedEntry) {
    return (
      <SafeAreaProvider>
        <NoteDetailScreen
          note={{
            id: selectedEntry.id,
            title: selectedEntry.title,
            content: selectedEntry.content || '',
            timestamp: new Date(selectedEntry.updatedAt).toLocaleString(),
          }}
          onBack={() => {
            setCurrentScreen('main');
            setSelectedEntryId(null);
          }}
          onEdit={handleNoteEdit}
          onDelete={handleDeleteEntry}
        />
      </SafeAreaProvider>
    );
  }

  if (currentScreen === 'listDetail' && selectedEntry) {
    return (
      <SafeAreaProvider>
        <ListDetailScreen
          list={{
            id: selectedEntry.id,
            title: selectedEntry.title,
            items: selectedEntry.items,
            timestamp: new Date(selectedEntry.updatedAt).toLocaleString(),
          }}
          onBack={() => {
            setCurrentScreen('main');
            setSelectedEntryId(null);
          }}
          onEdit={handleListEdit}
          onDelete={handleDeleteEntry}
          onToggleItem={toggleListItem}
        />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.container}>
          <StatusBar style="light" backgroundColor="#667eea" translucent={false} />

          <View style={styles.header}>
            <Text style={styles.headerTitle}>ShopNote</Text>
            <Text style={styles.headerSubtitle}>
              {entries.length === 1 ? '1 saved entry' : `${entries.length} saved entries`}
            </Text>
            <View style={styles.tabRow}>
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'note' && styles.tabButtonActive]}
                onPress={() => handleTabSelection('note')}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, activeTab === 'note' && styles.tabTextActive]}>Notes</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabButton, activeTab === 'list' && styles.tabButtonActive]}
                onPress={() => handleTabSelection('list')}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, activeTab === 'list' && styles.tabTextActive]}>Lists</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={{ flex: 1 }} {...swipeResponder.panHandlers}>
            <FlatList
              style={styles.feed}
              data={activeTab === 'note' ? noteEntries : listEntries}
              renderItem={activeTab === 'note' ? renderNoteCard : renderListCard}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={renderEmptyState}
              ListHeaderComponent={activeTab === 'note' ? NotesHeader : ListsHeader}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              ListFooterComponent={<View style={styles.listFooterSpacing} />}
            />
          </View>

          <Modal
            visible={isEditorVisible}
            animationType="fade"
            transparent
            onRequestClose={closeEditor}
            statusBarTranslucent
          >
            <KeyboardAvoidingView
              style={styles.modalOverlay}
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
              <Pressable
                style={styles.modalBackground}
                onPress={closeEditor}
              >
                <Pressable
                  style={styles.modalDialog}
                  onPress={(e) => e.stopPropagation()}
                >
                  <View style={styles.dialogHeader}>
                    <View>
                      <Text style={styles.dialogTitle}>
                        {editingId ? 'Edit' : 'New'} {mode === 'note' ? 'Note' : 'List'}
                      </Text>
                      <Text style={styles.dialogSubtitle}>
                        {mode === 'note' ? 'Capture your thoughts' : 'Organize your items'}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.closeButton}
                      onPress={closeEditor}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.closeButtonText}>✕</Text>
                    </TouchableOpacity>
                  </View>

                  <ScrollView
                    style={styles.dialogBody}
                    contentContainerStyle={styles.dialogBodyContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                  >
                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>{mode === 'note' ? 'Title' : 'Name'}</Text>
                      <TextInput
                        style={styles.dialogInput}
                        placeholder={mode === 'note' ? 'Enter note title' : 'Enter list name'}
                        placeholderTextColor="#9ca3af"
                        value={titleInput}
                        onChangeText={setTitleInput}
                        autoFocus={!editingId}
                      />
                    </View>

                    {mode === 'note' ? (
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Content</Text>
                        <TextInput
                          style={styles.dialogTextarea}
                          placeholder="Write your thoughts here..."
                          placeholderTextColor="#9ca3af"
                          value={noteContent}
                          onChangeText={setNoteContent}
                          multiline
                          textAlignVertical="top"
                        />
                      </View>
                    ) : (
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>Items</Text>
                        <View style={styles.listInputRow}>
                          <TextInput
                            style={styles.listItemInput}
                            placeholder="Type an item and press Add"
                            placeholderTextColor="#9ca3af"
                            value={listItemInput}
                            onChangeText={setListItemInput}
                            onSubmitEditing={handleAddDraftItem}
                            returnKeyType="done"
                            blurOnSubmit={false}
                          />
                          <TouchableOpacity
                            style={[styles.addItemButton, !listItemInput.trim() && styles.addItemButtonDisabled]}
                            onPress={handleAddDraftItem}
                            disabled={!listItemInput.trim()}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.addItemButtonText}>+</Text>
                          </TouchableOpacity>
                        </View>
                        {listDraftItems.length > 0 ? (
                          <View style={styles.itemsList}>
                            {listDraftItems.map((item, index) => (
                              <View key={item.id} style={styles.itemRow}>
                                <Text style={styles.itemText}>{index + 1}. {item.text}</Text>
                                <TouchableOpacity
                                  onPress={() => handleRemoveDraftItem(item.id)}
                                  activeOpacity={0.6}
                                  style={styles.removeButton}
                                >
                                  <Text style={styles.removeButtonText}>✕</Text>
                                </TouchableOpacity>
                              </View>
                            ))}
                          </View>
                        ) : (
                          <Text style={styles.emptyListHint}>No items yet. Add your first item above.</Text>
                        )}
                      </View>
                    )}
                  </ScrollView>

                  <View style={styles.dialogFooter}>
                    <TouchableOpacity
                      style={styles.cancelButton}
                      onPress={closeEditor}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.saveButton}
                      onPress={handleSaveEntry}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.saveButtonText}>
                        {editingId ? 'Update' : 'Save'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </Pressable>
              </Pressable>
            </KeyboardAvoidingView>
          </Modal>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#667eea',
  },
  container: {
    flex: 1,
    backgroundColor: '#f3f4f8',
  },
  header: {
    backgroundColor: '#667eea',
    paddingTop: 56,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#f0f0ff',
    marginTop: 6,
  },
  tabRow: {
    flexDirection: 'row',
    marginTop: 16,
    backgroundColor: '#7f8ef5',
    borderRadius: 16,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tabButtonActive: {
    backgroundColor: '#fff',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#e1e4ff',
  },
  tabTextActive: {
    color: '#4452c4',
  },

  notesHeaderWrapper: {
    marginBottom: 0,
  },
  createCard: {
    marginTop: 16,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 2,
    borderColor: '#e0e7ff',
  },
  createCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  createIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#eef2ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  createIcon: {
    fontSize: 24,
  },
  createTextBlock: {
    flex: 1,
  },
  createTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  createSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  listSummaryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 18,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 1,
  },
  listSummaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 24,
    marginBottom: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  summaryColumn: {
    alignItems: 'center',
    flex: 1,
  },
  summaryMetric: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2a2d46',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#7a7d95',
    marginTop: 2,
  },
  overallProgressTrack: {
    height: 6,
    backgroundColor: '#edf0ff',
    borderRadius: 999,
    marginTop: 16,
    overflow: 'hidden',
  },
  overallProgressFill: {
    height: '100%',
    backgroundColor: '#667eea',
  },
  overallProgressLabel: {
    fontSize: 12,
    color: '#5a5d72',
    marginTop: 8,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 100,
    flexGrow: 1,
  },
  feed: {
    flex: 1,
  },
  entryCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  entryTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
    marginRight: 12,
    lineHeight: 24,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  menuDots: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuDotsText: {
    fontSize: 20,
    color: '#6b7280',
    fontWeight: 'bold',
    lineHeight: 20,
  },
  badge: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeNote: {
    backgroundColor: '#dbeafe',
  },
  badgeList: {
    backgroundColor: '#d1fae5',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#374151',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  noteSnippet: {
    fontSize: 15,
    lineHeight: 22,
    color: '#4b5563',
    marginBottom: 10,
  },
  listProgressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressText: {
    fontSize: 13,
    color: '#6b7280',
    fontWeight: '500',
  },
  progressPercent: {
    fontSize: 13,
    fontWeight: '700',
    color: '#667eea',
  },
  progressTrack: {
    height: 6,
    backgroundColor: '#edf0ff',
    borderRadius: 999,
    marginBottom: 12,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#667eea',
  },
  listItemsPreview: {
    marginBottom: 12,
  },
  listPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    marginRight: 12,
  },
  checkboxEmpty: {
    borderWidth: 1,
    borderColor: '#ccc',
    backgroundColor: '#fff',
  },
  checkboxChecked: {
    backgroundColor: '#667eea',
  },
  listItemText: {
    fontSize: 15,
    color: '#333',
  },
  listItemTextChecked: {
    textDecorationLine: 'line-through',
    color: '#949494',
  },
  moreItemsText: {
    marginTop: 4,
    fontSize: 13,
    color: '#7a7d95',
    fontStyle: 'italic',
  },
  timestamp: {
    fontSize: 12,
    color: '#9ca3af',
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 32,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
    opacity: 0.5,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  listFooterSpacing: {
    height: 20,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  modalDialog: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    width: '90%',
    maxWidth: 500,
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 10,
  },
  dialogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  dialogTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  dialogSubtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#6b7280',
    fontWeight: '400',
  },
  dialogBody: {
    maxHeight: 450,
  },
  dialogBodyContent: {
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dialogInput: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  dialogTextarea: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#374151',
    minHeight: 120,
    maxHeight: 200,
    textAlignVertical: 'top',
  },
  listInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  listItemInput: {
    flex: 1,
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111827',
  },
  addItemButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#667eea',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addItemButtonDisabled: {
    backgroundColor: '#d1d5db',
  },
  addItemButtonText: {
    fontSize: 24,
    color: '#ffffff',
    fontWeight: '400',
  },
  itemsList: {
    marginTop: 12,
    gap: 8,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  itemText: {
    fontSize: 15,
    color: '#374151',
    flex: 1,
    marginRight: 12,
  },
  removeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fee2e2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButtonText: {
    fontSize: 14,
    color: '#dc2626',
  },
  emptyListHint: {
    marginTop: 12,
    fontSize: 14,
    color: '#9ca3af',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  dialogFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  cancelButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6b7280',
  },
  saveButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#667eea',
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f4f5f9',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 15,
    color: '#555',
  },
});

import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

interface ListItem {
  id: string;
  text: string;
  checked: boolean;
}

interface ListDetailScreenProps {
  list: {
    id: string;
    title: string;
    items: ListItem[];
    timestamp: string;
  };
  onBack: () => void;
  onEdit: (id: string, title: string, items: ListItem[]) => void;
  onDelete: (id: string) => void;
  onToggleItem: (listId: string, itemId: string) => void;
}

export default function ListDetailScreen({
  list,
  onBack,
  onEdit,
  onDelete,
  onToggleItem,
}: ListDetailScreenProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [titleInput, setTitleInput] = useState(list.title);
  const [itemInput, setItemInput] = useState('');
  const [listItems, setListItems] = useState<ListItem[]>(list.items);
  const [editingItems, setEditingItems] = useState<ListItem[]>(list.items);
  const [menuVisible, setMenuVisible] = useState(false);

  useEffect(() => {
    setTitleInput(list.title);
    setListItems(list.items);
    if (!isEditing) {
      setEditingItems(list.items);
    }
  }, [list, isEditing]);

  const completedCount = useMemo(
    () => listItems.filter((item) => item.checked).length,
    [listItems]
  );
  const totalCount = listItems.length;
  const completionPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleAddItem = () => {
    const trimmed = itemInput.trim();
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

    const newItems = segments.map((text, index) => ({
      id: `${Date.now()}-${index}`,
      text,
      checked: false,
    }));

    setEditingItems((prev) => [...prev, ...newItems]);
    setItemInput('');
  };

  const handleRemoveItem = (itemId: string) => {
    setEditingItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const handleSave = () => {
    const trimmedTitle = titleInput.trim();
    if (!trimmedTitle) {
      Alert.alert('List needs a name', 'Give your list a title before saving.');
      return;
    }

    if (editingItems.length === 0) {
      Alert.alert('Empty list', 'Add at least one item before saving.');
      return;
    }

    onEdit(list.id, trimmedTitle, editingItems);
    setListItems(editingItems);
    setIsEditing(false);
  };

  const handleToggleItem = (itemId: string) => {
    setListItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, checked: !item.checked } : item
      )
    );
    onToggleItem(list.id, itemId);
  };

  const handleDelete = () => {
    setMenuVisible(false);
    Alert.alert(
      'Delete List',
      'Are you sure you want to delete this list?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(list.id),
        },
      ]
    );
  };

  return (
    <>
      <StatusBar style="light" backgroundColor="#667eea" translucent={false} />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.breadcrumbRow}>
              <TouchableOpacity
                onPress={onBack}
                style={styles.navLink}
                activeOpacity={0.8}
              >
                <Text style={styles.navLinkIcon}>←</Text>
                <Text style={styles.navLinkText}>Lists</Text>
              </TouchableOpacity>
              <Text style={styles.navSeparator}>›</Text>
              <Text style={styles.navCurrent}>{isEditing ? 'Editing' : 'Details'}</Text>
            </View>
            <TouchableOpacity
              onPress={() => setMenuVisible(true)}
              style={styles.optionsButton}
              activeOpacity={0.8}
            >
              <Text style={styles.optionsIcon}>⋮</Text>
            </TouchableOpacity>
          </View>

          {/* Progress Card */}
          {!isEditing && (
            <View style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressText}>
                  {completedCount} of {totalCount} completed
                </Text>
                <Text style={styles.progressPercent}>{completionPercent}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${completionPercent}%` }]} />
              </View>
            </View>
          )}

          {/* Content */}
          <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
            {isEditing ? (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>List Name</Text>
                  <TextInput
                    style={styles.titleInput}
                    value={titleInput}
                    onChangeText={setTitleInput}
                    placeholder="List name"
                    placeholderTextColor="#9ca3af"
                    autoFocus
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Items</Text>
                  <View style={styles.addItemRow}>
                    <TextInput
                      style={styles.itemInput}
                      value={itemInput}
                      onChangeText={setItemInput}
                      placeholder="Type items, separate with commas"
                      placeholderTextColor="#9ca3af"
                      onSubmitEditing={handleAddItem}
                      returnKeyType="done"
                      blurOnSubmit={false}
                    />
                    <TouchableOpacity
                      style={[styles.addButton, !itemInput.trim() && styles.addButtonDisabled]}
                      onPress={handleAddItem}
                      disabled={!itemInput.trim()}
                    >
                      <Text style={styles.addButtonText}>+</Text>
                    </TouchableOpacity>
                  </View>

                  {editingItems.length > 0 ? (
                    <View style={styles.editItemsList}>
                      {editingItems.map((item, index) => (
                        <View key={item.id} style={styles.editItemRow}>
                          <Text style={styles.editItemText}>
                            {index + 1}. {item.text}
                          </Text>
                          <TouchableOpacity
                            onPress={() => handleRemoveItem(item.id)}
                            style={styles.removeButton}
                          >
                            <Text style={styles.removeButtonText}>✕</Text>
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text style={styles.emptyHint}>No items yet. Add your first item above.</Text>
                  )}
                </View>
              </>
            ) : (
              <>
                <Text style={styles.timestamp}>{list.timestamp}</Text>
                {listItems.length > 0 ? (
                  <View style={styles.itemsList}>
                    {listItems.map((item, index) => (
                      <TouchableOpacity
                        key={item.id}
                        style={styles.itemRow}
                        onPress={() => handleToggleItem(item.id)}
                        activeOpacity={0.7}
                      >
                        <View
                          style={[
                            styles.checkbox,
                            item.checked ? styles.checkboxChecked : styles.checkboxEmpty,
                          ]}
                        >
                          {item.checked && <Text style={styles.checkmark}>✓</Text>}
                        </View>
                        <Text
                          style={[
                            styles.itemText,
                            item.checked && styles.itemTextCompleted,
                          ]}
                        >
                          {index + 1}. {item.text}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyIcon}>📝</Text>
                    <Text style={styles.emptyText}>No items in this list</Text>
                  </View>
                )}
              </>
            )}
          </ScrollView>

          {/* Action Buttons (when editing) */}
          {isEditing && (
            <View style={styles.footer}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setTitleInput(list.title);
                  setEditingItems(list.items);
                  setItemInput('');
                  setIsEditing(false);
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                <Text style={styles.saveButtonText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Menu Modal */}
          <Modal
            visible={menuVisible}
            transparent
            animationType="fade"
            onRequestClose={() => setMenuVisible(false)}
          >
            <TouchableOpacity
              style={styles.menuOverlay}
              activeOpacity={1}
              onPress={() => setMenuVisible(false)}
            >
              <View style={styles.menuDialog}>
                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => {
                    setMenuVisible(false);
                    setEditingItems(listItems);
                    setIsEditing(true);
                  }}
                >
                  <Text style={styles.menuItemIcon}>✏️</Text>
                  <Text style={styles.menuItemText}>Edit</Text>
                </TouchableOpacity>
                <View style={styles.menuDivider} />
                <TouchableOpacity style={styles.menuItem} onPress={handleDelete}>
                  <Text style={styles.menuItemIcon}>🗑️</Text>
                  <Text style={[styles.menuItemText, styles.menuItemTextDanger]}>
                    Delete
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </Modal>
        </View>
      </SafeAreaView>
    </>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#667eea',
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  breadcrumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  navLinkIcon: {
    fontSize: 16,
    color: '#ecf2ff',
    fontWeight: '600',
  },
  navLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ecf2ff',
    letterSpacing: 0.2,
  },
  navSeparator: {
    fontSize: 16,
    color: '#cbd2ff',
    fontWeight: '600',
  },
  navCurrent: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    letterSpacing: 0.3,
  },
  optionsButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionsIcon: {
    fontSize: 22,
    color: '#ffffff',
    fontWeight: '700',
  },
  progressCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 18,
    marginTop: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  progressPercent: {
    fontSize: 14,
    fontWeight: '700',
    color: '#667eea',
  },
  progressTrack: {
    height: 6,
    backgroundColor: '#edf0ff',
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#667eea',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  timestamp: {
    fontSize: 13,
    color: '#9ca3af',
    marginBottom: 16,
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
  titleInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    fontWeight: '500',
    color: '#111827',
  },
  addItemRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  itemInput: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111827',
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#667eea',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonDisabled: {
    backgroundColor: '#d1d5db',
  },
  addButtonText: {
    fontSize: 24,
    color: '#ffffff',
  },
  editItemsList: {
    gap: 8,
  },
  editItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  editItemText: {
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
  emptyHint: {
    marginTop: 8,
    fontSize: 14,
    color: '#9ca3af',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  itemsList: {
    gap: 12,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxEmpty: {
    borderWidth: 2,
    borderColor: '#d1d5db',
    backgroundColor: '#ffffff',
  },
  checkboxChecked: {
    backgroundColor: '#667eea',
    borderWidth: 0,
  },
  checkmark: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: 'bold',
  },
  itemText: {
    flex: 1,
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
  },
  itemTextCompleted: {
    textDecorationLine: 'line-through',
    color: '#9ca3af',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
    opacity: 0.5,
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  saveButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#667eea',
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuDialog: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: 240,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  menuItemIcon: {
    fontSize: 20,
  },
  menuItemText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  menuItemTextDanger: {
    color: '#dc2626',
  },
  menuDivider: {
    height: 1,
    backgroundColor: '#f3f4f6',
  },
});

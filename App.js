import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { MaterialIcons } from '@expo/vector-icons';
import PrivacyPolicy from './PrivacyPolicy';
import AboutScreen from './AboutScreen';
import { initializeDatabase } from './src/core/database';
import { FileManager } from './src/core/storage';
import { FolderRepository, NoteRepository, ListItemRepository } from './src/data/repositories';

export default function App() {
  const [itemName, setItemName] = useState('');
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [shoppingList, setShoppingList] = useState([]);
  const [currentScreen, setCurrentScreen] = useState('home');
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [isInitializing, setIsInitializing] = useState(true);
  const [initError, setInitError] = useState(null);

  // Initialize database on app start
  useEffect(() => {
    async function initialize() {
      try {
        console.log('🚀 Initializing ShopNote...');
        await initializeDatabase();
        await FileManager.initialize();
        
        // Create default folder if none exists
        const folders = await FolderRepository.findRoots();
        if (folders.length === 0) {
          await FolderRepository.create({
            name: 'My Notes',
            icon: 'folder',
            color: '#667eea',
          });
          console.log('✅ Created default folder');
        }
        
        console.log('✅ ShopNote initialized successfully');
        setIsInitializing(false);
      } catch (error) {
        console.error('❌ Initialization failed:', error);
        setInitError(error.message);
        setIsInitializing(false);
      }
    }

    initialize();
  }, []);

  const [itemName, setItemName] = useState('');
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [shoppingList, setShoppingList] = useState([]);
  const [selectedCurrency, setSelectedCurrency] = useState('USD');

  const currencies = {
    USD: { symbol: '$', name: 'US Dollar' },
    GHS: { symbol: '₵', name: 'Ghana Cedi' },
    GBP: { symbol: '£', name: 'British Pound' },
    EUR: { symbol: '€', name: 'Euro' },
    NGN: { symbol: '₦', name: 'Nigerian Naira' },
  };

  const addItem = () => {
    if (!itemName.trim()) {
      alert('Please enter an item name');
      return;
    }

    const newItem = {
      id: Date.now().toString(),
      name: itemName.trim(),
      price: price.trim(),
      notes: notes.trim(),
      currency: selectedCurrency,
      timestamp: new Date().toISOString(),
    };

    setShoppingList([newItem, ...shoppingList]);
    clearForm();
  };

  const deleteItem = (id) => {
    setShoppingList(shoppingList.filter(item => item.id !== id));
  };

  const clearForm = () => {
    setItemName('');
    setPrice('');
    setNotes('');
  };

  const getTotalPrice = () => {
    return shoppingList
      .filter(item => item.price && item.currency === selectedCurrency)
      .reduce((sum, item) => sum + (parseFloat(item.price) || 0), 0)
      .toFixed(2);
  };

  // Show loading screen while initializing
  if (isInitializing) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <View style={styles.background}>
          <MaterialIcons name="note" size={80} color="#fff" />
          <Text style={[styles.headerTitle, { marginTop: 20, marginBottom: 10 }]}>ShopNote</Text>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={[styles.headerSubtitle, { marginTop: 10 }]}>Initializing database...</Text>
        </View>
      </View>
    );
  }

  // Show error screen if initialization failed
  if (initError) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <View style={styles.background}>
          <MaterialIcons name="error" size={80} color="#fff" />
          <Text style={[styles.headerTitle, { marginTop: 20, marginBottom: 10 }]}>Initialization Error</Text>
          <Text style={[styles.headerSubtitle, { textAlign: 'center', paddingHorizontal: 20 }]}>{initError}</Text>
        </View>
      </View>
    );
  }

  if (currentScreen === 'privacy') {
    return <PrivacyPolicy onBack={() => setCurrentScreen('home')} />;
  }

  if (currentScreen === 'about') {
    return <AboutScreen onBack={() => setCurrentScreen('home')} />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.background}>
        <StatusBar style="light" />
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView 
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.header}>
              <MaterialIcons name="note" size={80} color="#fff" style={styles.headerIcon} />
              <Text style={styles.headerTitle}>ShopNote</Text>
              <Text style={styles.headerSubtitle}>Keep track of your shopping notes</Text>
              
              <View style={styles.menuButtons}>
                <TouchableOpacity 
                  style={styles.menuButton}
                  onPress={() => setCurrentScreen('about')}
                  activeOpacity={0.7}
                >
                  <MaterialIcons name="info" size={16} color="#fff" style={styles.menuIcon} />
                  <Text style={styles.menuButtonText}>About</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.menuButton}
                  onPress={() => setCurrentScreen('privacy')}
                  activeOpacity={0.7}
                >
                  <MaterialIcons name="lock" size={16} color="#fff" style={styles.menuIcon} />
                  <Text style={styles.menuButtonText}>Privacy</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Select Currency</Text>
                <View style={styles.currencySelector}>
                  {Object.keys(currencies).map((currency) => (
                    <TouchableOpacity
                      key={currency}
                      style={[
                        styles.currencyButton,
                        selectedCurrency === currency && styles.currencyButtonActive,
                      ]}
                      onPress={() => setSelectedCurrency(currency)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.currencyButtonText,
                          selectedCurrency === currency && styles.currencyButtonTextActive,
                        ]}
                      >
                        {currencies[currency].symbol} {currency}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Item Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter item name"
                  placeholderTextColor="#999"
                  value={itemName}
                  onChangeText={setItemName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Price ({currencies[selectedCurrency].symbol}) - Optional</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter price"
                  placeholderTextColor="#999"
                  keyboardType="decimal-pad"
                  value={price}
                  onChangeText={setPrice}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Notes - Optional</Text>
                <TextInput
                  style={[styles.input, styles.notesInput]}
                  placeholder="Add notes (size, color, store, etc.)"
                  placeholderTextColor="#999"
                  multiline
                  numberOfLines={3}
                  value={notes}
                  onChangeText={setNotes}
                />
              </View>

              <View style={styles.buttonRow}>
                <TouchableOpacity 
                  style={[styles.button, styles.calculateButton]} 
                  onPress={addItem}
                  activeOpacity={0.8}
                >
                  <MaterialIcons name="add" size={20} color="#fff" />
                  <Text style={styles.buttonText}>Add Item</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.button, styles.clearButton]} 
                  onPress={clearForm}
                  activeOpacity={0.8}
                >
                  <Text style={styles.clearButtonText}>Clear</Text>
                </TouchableOpacity>
              </View>
            </View>

            {shoppingList.length > 0 && (
              <View style={styles.totalCard}>
                <Text style={styles.totalLabel}>Total ({selectedCurrency}): {currencies[selectedCurrency].symbol}{getTotalPrice()}</Text>
                <Text style={styles.itemCount}>{shoppingList.length} item(s)</Text>
              </View>
            )}

            {shoppingList.map((item) => (
              <View key={item.id} style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <TouchableOpacity 
                    onPress={() => deleteItem(item.id)}
                    style={styles.deleteButton}
                  >
                    <MaterialIcons name="delete" size={24} color="#e74c3c" />
                  </TouchableOpacity>
                </View>
                
                {item.price && (
                  <Text style={styles.itemPrice}>
                    {currencies[item.currency].symbol}{item.price}
                  </Text>
                )}
                
                {item.notes && (
                  <Text style={styles.itemNotes}>{item.notes}</Text>
                )}
                
                <Text style={styles.itemTimestamp}>
                  {new Date(item.timestamp).toLocaleDateString()} {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            ))}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
    backgroundColor: '#667eea',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  headerIcon: {
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  currencySelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  currencyButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    backgroundColor: '#f5f5f5',
  },
  currencyButtonActive: {
    borderColor: '#667eea',
    backgroundColor: '#667eea',
  },
  currencyButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666',
  },
  currencyButtonTextActive: {
    color: '#fff',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    padding: 15,
    fontSize: 18,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    color: '#333',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
  },
  button: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  calculateButton: {
    backgroundColor: '#667eea',
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  notesInput: {
    height: 80,
    textAlignVertical: 'top',
    paddingTop: 15,
  },
  clearButton: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#667eea',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  clearButtonText: {
    color: '#667eea',
    fontSize: 18,
    fontWeight: 'bold',
  },
  totalCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#27ae60',
  },
  itemCount: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  itemName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    marginRight: 10,
  },
  deleteButton: {
    padding: 4,
  },
  itemPrice: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#667eea',
    marginBottom: 8,
  },
  itemNotes: {
    fontSize: 15,
    color: '#666',
    marginBottom: 8,
    lineHeight: 22,
  },
  itemTimestamp: {
    fontSize: 12,
  menuButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
}); backgroundColor: '#e0e0e0',
    marginVertical: 8,
  },
  menuButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  menuButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    gap: 6,
  },
  menuIcon: {
    marginRight: 2,
  },
  menuButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

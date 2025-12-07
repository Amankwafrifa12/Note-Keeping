import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function AboutScreen({ onBack }) {
  const openEmail = () => {
    Linking.openURL('mailto:support@ninaclemen.cafe');
  };

  return (
    <View style={styles.container}>
      <View style={styles.background}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>About</Text>
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <MaterialIcons name="note" size={100} color="#667eea" style={styles.appIcon} />
            <Text style={styles.appName}>ShopNote</Text>
            <Text style={styles.version}>Version 1.0.0</Text>

            <View style={styles.divider} />

            <Text style={styles.sectionTitle}>About This App</Text>
            <Text style={styles.text}>
              ShopNote is a simple, fast, and free tool to help you keep track of your shopping 
              notes, items, and prices. Perfect for shopping lists, price comparisons, or 
              remembering important details.
            </Text>

            <Text style={styles.sectionTitle}>Features</Text>
            <Text style={styles.text}>
              ✓ Quick note taking{'\n'}
              ✓ Track items and prices{'\n'}
              ✓ Clean and intuitive interface{'\n'}
              ✓ No ads or tracking{'\n'}
              ✓ Works offline{'\n'}
              ✓ Completely free
            </Text>

            <Text style={styles.sectionTitle}>Privacy</Text>
            <Text style={styles.text}>
              Your privacy matters. This app does not collect, store, or share any personal 
              data. All notes are stored locally on your device.
            </Text>

            <Text style={styles.sectionTitle}>Support</Text>
            <Text style={styles.text}>
              Have questions or feedback? We'd love to hear from you!
            </Text>
            
            <TouchableOpacity style={styles.contactButton} onPress={openEmail}>
              <Text style={styles.contactButtonText}>Contact Support</Text>
            </TouchableOpacity>

            <Text style={styles.copyright}>
              © 2025 Schedule For. All rights reserved.
            </Text>
          </View>
        </ScrollView>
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
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  backButton: {
    marginBottom: 10,
  },
  backText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 0,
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
    alignItems: 'center',
  },
  appIcon: {
    marginBottom: 15,
  },
  appName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  version: {
    fontSize: 16,
    color: '#999',
    marginBottom: 20,
  },
  divider: {
    width: '100%',
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 15,
    marginBottom: 10,
    alignSelf: 'flex-start',
    width: '100%',
  },
  text: {
    fontSize: 15,
    color: '#666',
    lineHeight: 24,
    marginBottom: 10,
    width: '100%',
  },
  contactButton: {
    backgroundColor: '#667eea',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 12,
    marginTop: 15,
    marginBottom: 20,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  contactButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  copyright: {
    fontSize: 13,
    color: '#999',
    marginTop: 10,
    textAlign: 'center',
  },
});

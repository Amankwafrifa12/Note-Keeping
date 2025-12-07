import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';

export default function PrivacyPolicy({ onBack }) {
  return (
    <View style={styles.container}>
      <View style={styles.background}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Privacy Policy</Text>
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Introduction</Text>
            <Text style={styles.text}>
              Discount Calculator ("we", "our", or "us") is committed to protecting your privacy. 
              This Privacy Policy explains how we handle information in our application.
            </Text>

            <Text style={styles.sectionTitle}>Information We Collect</Text>
            <Text style={styles.text}>
              This app does NOT collect, store, or transmit any personal information or data. 
              All calculations are performed locally on your device.
            </Text>

            <Text style={styles.sectionTitle}>Data Storage</Text>
            <Text style={styles.text}>
              • No user data is collected{'\n'}
              • No personal information is stored{'\n'}
              • No data is transmitted to external servers{'\n'}
              • All calculations are done locally on your device
            </Text>

            <Text style={styles.sectionTitle}>Permissions</Text>
            <Text style={styles.text}>
              This app does not require any special permissions and does not access:
              {'\n'}• Your contacts{'\n'}
              • Your location{'\n'}
              • Your camera or photos{'\n'}
              • Your files{'\n'}
              • Your network information
            </Text>

            <Text style={styles.sectionTitle}>Third-Party Services</Text>
            <Text style={styles.text}>
              This app does not use any third-party services, analytics, or advertising networks.
            </Text>

            <Text style={styles.sectionTitle}>Children's Privacy</Text>
            <Text style={styles.text}>
              This app is safe for users of all ages. We do not knowingly collect any information 
              from anyone, including children under 13.
            </Text>

            <Text style={styles.sectionTitle}>Changes to Privacy Policy</Text>
            <Text style={styles.text}>
              We may update this Privacy Policy from time to time. Any changes will be reflected 
              in the app with an updated effective date.
            </Text>

            <Text style={styles.sectionTitle}>Contact Us</Text>
            <Text style={styles.text}>
              If you have questions about this Privacy Policy, please contact us at:{'\n'}
              Email: support@schedulefor.com
            </Text>

            <Text style={styles.lastUpdated}>Last Updated: December 3, 2025</Text>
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
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  text: {
    fontSize: 15,
    color: '#666',
    lineHeight: 24,
    marginBottom: 10,
  },
  lastUpdated: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 20,
    textAlign: 'center',
  },
});

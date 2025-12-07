import { initializeDatabase, closeDatabase, deleteDatabase } from './core/database';
import { FileManager } from './core/storage';
import { 
  FolderRepository, 
  NoteRepository, 
  ListItemRepository, 
  TagRepository 
} from './data/repositories';
import { SmartItemParser } from './core/parsers';

/**
 * Test suite for ShopNote database layer
 */
export async function runDatabaseTests() {
  console.log('🧪 Starting database tests...\n');

  try {
    // Initialize
    await deleteDatabase();
    await initializeDatabase();
    await FileManager.initialize();

    // Test 1: Folder operations
    console.log('📁 Test 1: Folder operations');
    const folder1 = await FolderRepository.create({
      name: 'Groceries',
      icon: 'shopping-cart',
      color: '#43e97b',
    });
    console.log('  ✓ Created folder:', folder1.name);

    const folder2 = await FolderRepository.create({
      name: 'Home Supplies',
      icon: 'home',
      color: '#4facfe',
      parentId: folder1.id,
    });
    console.log('  ✓ Created subfolder:', folder2.name);

    const tree = await FolderRepository.getFolderTree();
    console.log('  ✓ Folder tree:', JSON.stringify(tree, null, 2));

    // Test 2: Note operations
    console.log('\n📝 Test 2: Note operations');
    const note1 = await NoteRepository.create({
      folderId: folder1.id,
      title: 'Weekly Shopping List',
      noteType: 'checklist',
    });
    console.log('  ✓ Created note:', note1.title);

    // Test 3: Smart list items
    console.log('\n✅ Test 3: Smart list items');
    const testInputs = [
      '2 kg Rice $5.99',
      '3 liters Milk 4.50',
      '5x Apples',
      'Bread $2',
      '1.5 kg Chicken $12.99',
    ];

    for (const input of testInputs) {
      const item = await ListItemRepository.create({
        noteId: note1.id,
        content: input,
      });
      console.log(`  ✓ Parsed: "${input}"`);
      console.log(`    → ${item.quantity || ''} ${item.unit || ''} ${item.itemName} ${item.price ? '$' + item.price : ''}`);
    }

    // Test 4: Budget calculation
    console.log('\n💰 Test 4: Budget calculation');
    const budget = await ListItemRepository.getBudgetSummary(note1.id);
    console.log('  ✓ Budget summary:', budget);

    // Test 5: Tags
    console.log('\n🏷️  Test 5: Tags');
    const tag1 = await TagRepository.create({ name: 'Urgent', color: '#ff6348' });
    const tag2 = await TagRepository.create({ name: 'Weekly', color: '#feca57' });
    await NoteRepository.addTag(note1.id, tag1.id);
    await NoteRepository.addTag(note1.id, tag2.id);
    console.log('  ✓ Added tags:', tag1.name, tag2.name);

    // Test 6: Search
    console.log('\n🔍 Test 6: Search');
    const searchResults = await NoteRepository.search('shopping');
    console.log('  ✓ Search results:', searchResults.length, 'notes found');

    // Test 7: Smart parser
    console.log('\n🧠 Test 7: Smart parser');
    const parseTests = [
      '10 kg potatoes $15',
      '2 liters olive oil',
      'butter $3.50',
    ];

    for (const test of parseTests) {
      const parsed = SmartItemParser.parse(test);
      const confidence = SmartItemParser.getConfidence(test);
      console.log(`  ✓ "${test}"`);
      console.log(`    → Parsed:`, parsed);
      console.log(`    → Confidence: ${(confidence * 100).toFixed(0)}%`);
    }

    // Test 8: Complete operations
    console.log('\n✔️  Test 8: Complete operations');
    const items = await ListItemRepository.findByNote(note1.id);
    await ListItemRepository.toggleComplete(items[0].id);
    await ListItemRepository.toggleComplete(items[1].id);
    console.log('  ✓ Marked 2 items as complete');

    const updatedBudget = await ListItemRepository.getBudgetSummary(note1.id);
    console.log('  ✓ Updated budget:', updatedBudget);

    // Final summary
    console.log('\n✅ All tests passed!\n');

    // Cleanup
    await closeDatabase();
    console.log('🔒 Database closed');

  } catch (error) {
    console.error('\n❌ Test failed:', error);
    throw error;
  }
}

// Run tests if executed directly
if (require.main === module) {
  runDatabaseTests()
    .then(() => {
      console.log('Done!');
      process.exit(0);
    })
    .catch(error => {
      console.error('Fatal error:', error);
      process.exit(1);
    });
}

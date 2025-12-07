import { ParsedItem } from '@data/models';

export class SmartItemParser {
  /**
   * Parse input like:
   * - "2 kg Rice $5"
   * - "3x Apples 2.50"
   * - "1 liter Milk"
   * - "Bread $2"
   * - "5 Oranges"
   */
  static parse(input: string): ParsedItem {
    const result: ParsedItem = {
      itemName: input.trim(),
    };

    // Patterns for parsing
    const patterns = {
      // Quantity + Unit: "2 kg", "3 liters", "5x", "10 pieces"
      quantityUnit: /^(\d+(?:\.\d+)?)\s*([a-zA-Z]+)?\s*/i,
      // Price: "$5", "5.50", "€10.99", "₦50"
      price: /[\$€£₦₵¢¥₹]?\s*(\d+(?:\.\d+)?)\s*$/,
    };

    let remaining = input.trim();

    // Extract quantity and unit
    const qtyMatch = remaining.match(patterns.quantityUnit);
    if (qtyMatch) {
      result.quantity = parseFloat(qtyMatch[1]);
      
      // Extract unit if present
      if (qtyMatch[2]) {
        const unit = qtyMatch[2].toLowerCase();
        // Normalize common units
        result.unit = this.normalizeUnit(unit);
      }
      
      remaining = remaining.substring(qtyMatch[0].length).trim();
    }

    // Extract price from the end
    const priceMatch = remaining.match(patterns.price);
    if (priceMatch) {
      result.price = parseFloat(priceMatch[1]);
      remaining = remaining.substring(0, remaining.length - priceMatch[0].length).trim();
    }

    // What's left is the item name
    result.itemName = remaining || input.trim();

    return result;
  }

  /**
   * Format parsed item back to display string
   */
  static format(parsed: ParsedItem | any, currency = '$'): string {
    const parts: string[] = [];
    
    if (parsed.quantity) {
      parts.push(parsed.quantity.toString());
      if (parsed.unit) {
        parts.push(parsed.unit);
      }
    }
    
    parts.push(parsed.itemName || parsed.content);
    
    if (parsed.price) {
      parts.push(`${currency}${parsed.price.toFixed(2)}`);
    }
    
    return parts.join(' ');
  }

  /**
   * Normalize unit names
   */
  private static normalizeUnit(unit: string): string {
    const unitMap: Record<string, string> = {
      // Weight
      'kg': 'kg',
      'kgs': 'kg',
      'kilogram': 'kg',
      'kilograms': 'kg',
      'g': 'g',
      'gram': 'g',
      'grams': 'g',
      'lb': 'lb',
      'lbs': 'lb',
      'pound': 'lb',
      'pounds': 'lb',
      'oz': 'oz',
      'ounce': 'oz',
      'ounces': 'oz',
      
      // Volume
      'l': 'L',
      'liter': 'L',
      'liters': 'L',
      'litre': 'L',
      'litres': 'L',
      'ml': 'mL',
      'milliliter': 'mL',
      'milliliters': 'mL',
      'millilitre': 'mL',
      'millilitres': 'mL',
      'gal': 'gal',
      'gallon': 'gal',
      'gallons': 'gal',
      
      // Quantity
      'x': 'x',
      'pc': 'pc',
      'pcs': 'pc',
      'piece': 'pc',
      'pieces': 'pc',
      'unit': 'unit',
      'units': 'unit',
      'item': 'item',
      'items': 'item',
      
      // Packages
      'box': 'box',
      'boxes': 'box',
      'pack': 'pack',
      'packs': 'pack',
      'bag': 'bag',
      'bags': 'bag',
      'bottle': 'bottle',
      'bottles': 'bottle',
      'can': 'can',
      'cans': 'can',
    };

    return unitMap[unit.toLowerCase()] || unit;
  }

  /**
   * Validate if a string can be parsed
   */
  static canParse(input: string): boolean {
    const parsed = this.parse(input);
    return !!(parsed.quantity || parsed.price || parsed.unit);
  }

  /**
   * Get parsing confidence score (0-1)
   */
  static getConfidence(input: string): number {
    const parsed = this.parse(input);
    let score = 0;
    
    if (parsed.quantity) score += 0.3;
    if (parsed.unit) score += 0.2;
    if (parsed.price) score += 0.3;
    if (parsed.itemName && parsed.itemName !== input) score += 0.2;
    
    return Math.min(score, 1.0);
  }
}

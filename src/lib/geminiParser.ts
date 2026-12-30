import { GoogleGenAI } from '@google/genai';
import type { Category, FamilyMember, TransactionType } from '../types/cashflow';

export interface ParsedCashflowNote {
  type: TransactionType;
  amount: number | null;
  title: string;
  note: string;
  categoryId?: string;
  memberId?: string;
  usedGemini: boolean;
}

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'cat-food': ['food', 'drink', 'coffee', 'grocery', 'groceries', 'dinner', 'lunch', 'breakfast', 'market', 'restaurant', 'pizza', 'sushi', 'makan', 'kopi'],
  'cat-home': ['home', 'rent', 'electric', 'electricity', 'water', 'internet', 'wifi', 'bill', 'utility', 'repair', 'ac', 'listrik'],
  'cat-shopping': ['shop', 'shopping', 'jacket', 'clothes', 'shoes', 'amazon', 'mall', 'linen', 'belanja', 'buy', 'bought'],
  'cat-trips': ['trip', 'flight', 'hotel', 'villa', 'vacation', 'holiday', 'bali', 'resort', 'travel'],
  'cat-transport': ['fuel', 'gas', 'toll', 'uber', 'grab', 'taxi', 'train', 'bus', 'parking', 'bensin'],
  'cat-health': ['health', 'doctor', 'dental', 'pharmacy', 'vitamin', 'clinic', 'salon', 'beauty', 'medicine'],
  'cat-sport': ['sport', 'gym', 'soccer', 'swim', 'tennis', 'padel', 'yoga', 'fitness'],
  'cat-kids': ['kid', 'kids', 'school', 'tuition', 'toy', 'book', 'camp', 'allowance', 'anak'],
  'cat-salary': ['salary', 'payroll', 'paycheck', 'gaji'],
  'cat-side': ['bonus', 'freelance', 'income', 'received', 'refund', 'sold', 'dividend'],
};

function fallbackParse(
  rawText: string,
  categories: Category[],
  members: FamilyMember[]
): ParsedCashflowNote {
  const lower = rawText.toLowerCase();
  const isIncome = /\b(salary|income|bonus|received|got paid|refund|freelance|gaji|earned)\b/i.test(lower);
  const type: TransactionType = isIncome ? 'income' : 'expense';

  const amountMatch = rawText.match(/(?:[$€£]|rp\.?\s*)?(\d{1,3}(?:[,\s]\d{3})+|\d+)(?:\.(\d{1,2}))?/i);
  let amount: number | null = null;
  if (amountMatch) {
    const cleaned = amountMatch[0].replace(/[^0-9.]/g, '');
    const parsed = Number.parseFloat(cleaned);
    if (Number.isFinite(parsed) && parsed > 0) amount = parsed;
  }

  let matchedMember: FamilyMember | undefined;
  for (const m of members) {
    if (lower.includes(m.displayName.toLowerCase())) {
      matchedMember = m;
      break;
    }
  }

  let matchedCategory: Category | undefined;
  for (const [catId, words] of Object.entries(CATEGORY_KEYWORDS)) {
    if (words.some((w) => lower.includes(w))) {
      matchedCategory = categories.find((c) => c.id === catId && c.type === type);
      if (matchedCategory) break;
    }
  }
  if (!matchedCategory) {
    matchedCategory = categories.find((c) => c.type === type);
  }

  const cleanTitle = rawText
    .replace(/(?:[$€£]|rp\.?\s*)?\d+(?:[.,]\d+)?/gi, '')
    .replace(/\b(spent|paid|bought|for|on|at|from)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    type,
    amount,
    title: cleanTitle ? cleanTitle.slice(0, 46) : matchedCategory?.name || 'Family Cashflow Note',
    note: rawText.trim(),
    categoryId: matchedCategory?.id,
    memberId: matchedMember?.id,
    usedGemini: false,
  };
}

export async function parseCashflowNoteSmart(
  rawText: string,
  categories: Category[],
  members: FamilyMember[],
  geminiApiKey?: string
): Promise<ParsedCashflowNote> {
  const local = fallbackParse(rawText, categories, members);
  if (!geminiApiKey?.trim()) {
    return local;
  }

  try {
    const ai = new GoogleGenAI({ apiKey: geminiApiKey.trim() });
    const categoryNames = categories.map((c) => `${c.id}:${c.name}(${c.type})`).join(', ');
    const memberNames = members.map((m) => `${m.id}:${m.displayName}`).join(', ');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Extract structured family cashflow data from this note: "${rawText}".
Available categories: ${categoryNames}
Available family members: ${memberNames}
Return ONLY valid JSON with keys: type ("expense"|"income"), amount (number|null), title (short string), note (string), categoryId (matching id), memberId (matching id or null).`,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text?.trim();
    if (!text) return local;
    const data = JSON.parse(text) as Partial<ParsedCashflowNote>;

    return {
      type: data.type === 'income' ? 'income' : 'expense',
      amount: typeof data.amount === 'number' && data.amount > 0 ? data.amount : local.amount,
      title: data.title || local.title,
      note: data.note || rawText.trim(),
      categoryId: categories.some((c) => c.id === data.categoryId) ? data.categoryId : local.categoryId,
      memberId: members.some((m) => m.id === data.memberId) ? data.memberId : local.memberId,
      usedGemini: true,
    };
  } catch {
    return local;
  }
}

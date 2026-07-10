import type { Category } from '../types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-food', name: '餐飲', icon: '🍜', type: 'expense', isCustom: false },
  { id: 'cat-transport', name: '交通', icon: '🚗', type: 'expense', isCustom: false },
  { id: 'cat-shopping', name: '購物', icon: '🛍️', type: 'expense', isCustom: false },
  { id: 'cat-entertainment', name: '娛樂', icon: '🎮', type: 'expense', isCustom: false },
  { id: 'cat-housing', name: '居住', icon: '🏠', type: 'expense', isCustom: false },
  { id: 'cat-medical', name: '醫療', icon: '💊', type: 'expense', isCustom: false },
  { id: 'cat-education', name: '教育', icon: '📚', type: 'expense', isCustom: false },
  { id: 'cat-utilities', name: '水電瓦斯', icon: '💡', type: 'expense', isCustom: false },
  { id: 'cat-subscription', name: '訂閱服務', icon: '📱', type: 'expense', isCustom: false },
  { id: 'cat-other-expense', name: '其他', icon: '📦', type: 'expense', isCustom: false },
  { id: 'cat-salary', name: '薪資', icon: '💰', type: 'income', isCustom: false },
  { id: 'cat-bonus', name: '獎金', icon: '🎁', type: 'income', isCustom: false },
  { id: 'cat-investment', name: '投資', icon: '📈', type: 'income', isCustom: false },
  { id: 'cat-other-income', name: '其他收入', icon: '💵', type: 'income', isCustom: false },
];

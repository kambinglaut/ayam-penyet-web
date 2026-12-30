export type UserRole = 'ADMIN' | 'CUSTOMER';

export interface Profile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface MenuCategory {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export type SpiceLevel = 'None' | 'Mild' | 'Medium' | 'Hot' | 'Extra Hot';

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  costEstimate: number;
  spiceLevel: SpiceLevel;
  available: boolean;
  featured: boolean;
  accentColor: string;
  prepMinutes: number;
  dishIcon: 'chicken' | 'duck' | 'side' | 'rice' | 'drink' | 'bundle';
  isDemo?: boolean;
}

export type OrderType = 'DINE_IN' | 'TAKEAWAY';
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
export type PaymentStatus = 'UNPAID' | 'PENDING_VERIFICATION' | 'VERIFIED' | 'REFUNDED';

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  tableNumber?: string;
  status: OrderStatus;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  paymentMethod: 'QRIS' | 'BANK_TRANSFER' | 'CASH' | 'EWALLET';
  notes: string;
  items: OrderItem[];
  deductedInventory: boolean;
  bookkept: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  sourceType: 'ORDER' | 'RESERVATION';
  sourceId: string;
  sourceRef: string;
  customerId: string;
  customerName: string;
  amount: number;
  method: 'QRIS' | 'BANK_TRANSFER' | 'CASH' | 'EWALLET';
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  proofNote: string;
  verifiedBy?: string;
  createdAt: string;
}

export type TableStatus = 'available' | 'reserved' | 'occupied' | 'unavailable';
export type TableZone = 'Main Hall' | 'Window' | 'Family Booth' | 'Terrace';

export interface RestaurantTable {
  id: string;
  label: string;
  zone: TableZone;
  capacity: number;
  shape: 'rect' | 'round';
  x: number;
  y: number;
  width: number;
  height: number;
  status: TableStatus;
}

export interface TableLayoutMeta {
  id: string;
  name: string;
  isSample: boolean;
  updatedAt: string;
}

export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'SEATED' | 'COMPLETED' | 'REJECTED' | 'CANCELLED';
export type DepositStatus = 'UNPAID' | 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED';

export interface Reservation {
  id: string;
  reservationCode: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  tableId: string;
  tableLabel: string;
  date: string;
  timeSlot: string;
  guests: number;
  depositAmount: number;
  depositStatus: DepositStatus;
  proofNote: string;
  proofFileName?: string;
  status: ReservationStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Ingredient {
  id: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  minThreshold: number;
  unitCost: number;
  expiryDate: string;
  supplier: string;
  updatedAt: string;
}

export interface RecipeEntry {
  id: string;
  menuItemId: string;
  ingredientId: string;
  quantityRequired: number;
}

export type MovementType = 'PURCHASE' | 'RECIPE_USAGE' | 'ADJUSTMENT' | 'DAMAGE';

export interface InventoryMovement {
  id: string;
  ingredientId: string;
  ingredientName: string;
  movementType: MovementType;
  quantityDelta: number;
  referenceId: string;
  reason: string;
  actor: string;
  createdAt: string;
}

export type DisposalStatus = 'PENDING_INSPECTION' | 'APPROVED_DISPOSAL' | 'DISPOSED';

export interface DamagedGood {
  id: string;
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: string;
  estimatedCost: number;
  reason: string;
  recordedDate: string;
  disposalStatus: DisposalStatus;
  recordedBy: string;
  createdAt: string;
}

export type ExpenseCategory =
  | 'INGREDIENT_PURCHASE'
  | 'UTILITIES'
  | 'WAGES'
  | 'RENT'
  | 'MARKETING'
  | 'PACKAGING'
  | 'OTHER';

export type DataClassification = 'VERIFIED' | 'ESTIMATED' | 'INCOMPLETE';

export interface ExpenseRecord {
  id: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  date: string;
  dataClass: DataClassification;
  recordedBy: string;
  createdAt: string;
}

export type BookkeepingEntryType = 'REVENUE' | 'COGS_PURCHASE' | 'WASTE_LOSS' | 'OPERATING_EXPENSE';

export interface BookkeepingEntry {
  id: string;
  dedupeKey: string;
  entryType: BookkeepingEntryType;
  category: string;
  description: string;
  amount: number;
  sourceType: 'ORDER' | 'EXPENSE' | 'DAMAGED_GOOD' | 'ADJUSTMENT';
  sourceId: string;
  dataClass: DataClassification;
  date: string;
  createdAt: string;
}

export type AiTaskType =
  | 'DAILY_SALES_REPORT'
  | 'MONTHLY_SALES_REPORT'
  | 'SALES_TREND_ANALYSIS'
  | 'LOW_STOCK_DETECTION'
  | 'EXPIRY_SCAN'
  | 'DAMAGE_COST_SUMMARY'
  | 'REPLENISHMENT_PLAN'
  | 'PROFITABILITY_ANALYSIS'
  | 'SEATING_SUGGESTION';

export type AiTaskStatus = 'COMPLETED' | 'AWAITING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'FAILED';

export interface AiTask {
  id: string;
  taskType: AiTaskType;
  title: string;
  status: AiTaskStatus;
  summary: string;
  requiresApproval: boolean;
  requestedBy: string;
  source: 'GEMINI' | 'SERVER_ANALYSIS';
  createdAt: string;
}

export interface AiApproval {
  id: string;
  taskId: string;
  proposalType: AiTaskType;
  title: string;
  rationale: string;
  proposedAction: Record<string, unknown>;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: 'ADMIN' | 'CUSTOMER' | 'SYSTEM' | 'AI_AGENT';
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface RestaurantSettings {
  restaurantName: string;
  tagline: string;
  address: string;
  phone: string;
  openHours: string;
  taxRate: number;
  reservationDepositPerGuest: number;
  minDepositAmount: number;
  depositPolicyNote: string;
  allowNegativeStockOverride: boolean;
}

export interface CartItem {
  menuItemId: string;
  quantity: number;
}

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  appendBookkeepingIdempotent,
  calculateOrderTotals,
  computeRecipeDeductions,
  generateOrderNumber,
  generateReservationCode,
  hasReservationConflict,
} from '../lib/businessLogic';
import {
  DEFAULT_SETTINGS,
  SEED_AI_APPROVALS,
  SEED_AI_TASKS,
  SEED_AUDIT_LOGS,
  SEED_BOOKKEEPING,
  SEED_CATEGORIES,
  SEED_DAMAGED_GOODS,
  SEED_EXPENSES,
  SEED_INGREDIENTS,
  SEED_MENU_ITEMS,
  SEED_MOVEMENTS,
  SEED_ORDERS,
  SEED_PAYMENTS,
  SEED_RECIPES,
  SEED_RESERVATIONS,
  SEED_TABLES,
} from '../lib/seedData';
import type {
  AiApproval,
  AiTask,
  AiTaskType,
  AuditLog,
  BookkeepingEntry,
  CartItem,
  DamagedGood,
  DataClassification,
  DisposalStatus,
  ExpenseCategory,
  ExpenseRecord,
  Ingredient,
  InventoryMovement,
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
  OrderType,
  PaymentRecord,
  Profile,
  RecipeEntry,
  Reservation,
  ReservationStatus,
  RestaurantSettings,
  RestaurantTable,
  TableLayoutMeta,
  UserRole,
} from '../types';

const ADMIN_BOOTSTRAP_EMAIL = '541251284@student.smktelkom-pwt.sch.id';
const CART_STORAGE_KEY = 'ap88_cart_v1';

export interface ToastNotice {
  id: string;
  tone: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

interface AppContextValue {
  // Auth
  firebaseUser: User | null;
  authReady: boolean;
  demoRole: UserRole | null;
  activeRole: UserRole | null;
  isDemoMode: boolean;
  profile: Profile | null;
  signInWithGoogle: () => Promise<void>;
  signOutAll: () => Promise<void>;
  enterDemoRole: (role: UserRole) => void;
  updateProfile: (patch: Pick<Profile, 'fullName' | 'phone' | 'address'>) => Promise<void>;

  // Connection state
  firestoreConnected: boolean;

  // Data
  categories: MenuCategory[];
  menuItems: MenuItem[];
  orders: Order[];
  payments: PaymentRecord[];
  tables: RestaurantTable[];
  layoutMeta: TableLayoutMeta;
  reservations: Reservation[];
  ingredients: Ingredient[];
  recipes: RecipeEntry[];
  movements: InventoryMovement[];
  damagedGoods: DamagedGood[];
  expenses: ExpenseRecord[];
  bookkeeping: BookkeepingEntry[];
  aiTasks: AiTask[];
  aiApprovals: AiApproval[];
  auditLogs: AuditLog[];
  settings: RestaurantSettings;

  // Cart
  cart: CartItem[];
  cartCount: number;
  addToCart: (menuItemId: string, qty?: number) => void;
  updateCartQty: (menuItemId: string, qty: number) => void;
  removeFromCart: (menuItemId: string) => void;
  clearCart: () => void;

  // Mutations
  saveMenuItem: (item: MenuItem) => Promise<void>;
  deleteMenuItem: (id: string) => Promise<void>;
  placeOrder: (input: {
    customerName: string;
    customerPhone: string;
    orderType: OrderType;
    tableNumber?: string;
    paymentMethod: 'QRIS' | 'BANK_TRANSFER' | 'CASH' | 'EWALLET';
    notes: string;
  }) => Promise<Order>;
  updateOrderStatus: (orderId: string, nextStatus: OrderStatus) => Promise<void>;
  verifyOrderPayment: (orderId: string, status: 'VERIFIED' | 'REFUNDED') => Promise<void>;
  createReservation: (input: {
    customerName: string;
    customerPhone: string;
    tableId: string;
    date: string;
    timeSlot: string;
    guests: number;
    proofNote: string;
    proofFileName?: string;
    notes: string;
  }) => Promise<Reservation>;
  verifyReservationDeposit: (reservationId: string, verified: boolean) => Promise<void>;
  updateReservationStatus: (reservationId: string, nextStatus: ReservationStatus) => Promise<void>;
  saveFloorPlan: (nextTables: RestaurantTable[], layoutName?: string) => Promise<void>;
  saveIngredient: (ingredient: Ingredient) => Promise<void>;
  adjustIngredientStock: (input: {
    ingredientId: string;
    movementType: 'PURCHASE' | 'ADJUSTMENT';
    quantityDelta: number;
    reason: string;
    recordExpense?: boolean;
  }) => Promise<void>;
  saveRecipe: (entry: RecipeEntry) => Promise<void>;
  deleteRecipe: (recipeId: string) => Promise<void>;
  recordDamagedGood: (input: {
    ingredientId: string;
    quantity: number;
    reason: string;
    recordedDate: string;
  }) => Promise<void>;
  updateDisposalStatus: (damageId: string, nextStatus: DisposalStatus) => Promise<void>;
  recordExpense: (input: {
    category: ExpenseCategory;
    description: string;
    amount: number;
    date: string;
    dataClass: DataClassification;
  }) => Promise<void>;
  recordBookkeepingCorrection: (input: {
    entryType: BookkeepingEntry['entryType'];
    category: string;
    description: string;
    amount: number;
    dataClass: DataClassification;
    date: string;
  }) => Promise<void>;
  runAiAgentTask: (taskType: AiTaskType, instruction?: string) => Promise<AiTask>;
  reviewAiApproval: (approvalId: string, decision: 'APPROVED' | 'REJECTED') => Promise<void>;
  saveSettings: (next: RestaurantSettings) => Promise<void>;

  // Notifications
  toasts: ToastNotice[];
  notify: (message: string, tone?: ToastNotice['tone']) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [demoRole, setDemoRole] = useState<UserRole | null>(null);
  const [firebaseRole, setFirebaseRole] = useState<UserRole | null>(null);
  const [firestoreConnected, setFirestoreConnected] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);

  const [categories, setCategories] = useState<MenuCategory[]>(SEED_CATEGORIES);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(SEED_MENU_ITEMS);
  const [orders, setOrders] = useState<Order[]>(SEED_ORDERS);
  const [payments, setPayments] = useState<PaymentRecord[]>(SEED_PAYMENTS);
  const [tables, setTables] = useState<RestaurantTable[]>(SEED_TABLES);
  const [layoutMeta, setLayoutMeta] = useState<TableLayoutMeta>({
    id: 'layout-main',
    name: 'Main Dining Sample Floor Plan',
    isSample: true,
    updatedAt: '2026-12-30T06:00:00Z',
  });
  const [reservations, setReservations] = useState<Reservation[]>(SEED_RESERVATIONS);
  const [ingredients, setIngredients] = useState<Ingredient[]>(SEED_INGREDIENTS);
  const [recipes, setRecipes] = useState<RecipeEntry[]>(SEED_RECIPES);
  const [movements, setMovements] = useState<InventoryMovement[]>(SEED_MOVEMENTS);
  const [damagedGoods, setDamagedGoods] = useState<DamagedGood[]>(SEED_DAMAGED_GOODS);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(SEED_EXPENSES);
  const [bookkeeping, setBookkeeping] = useState<BookkeepingEntry[]>(SEED_BOOKKEEPING);
  const [aiTasks, setAiTasks] = useState<AiTask[]>(SEED_AI_TASKS);
  const [aiApprovals, setAiApprovals] = useState<AiApproval[]>(SEED_AI_APPROVALS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(SEED_AUDIT_LOGS);
  const [settings, setSettings] = useState<RestaurantSettings>(DEFAULT_SETTINGS);

  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const submittingOrderRef = useRef(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  const notify = useCallback((message: string, tone: ToastNotice['tone'] = 'info') => {
    const id = makeId('tst');
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Firestore connection probe on mount
  useEffect(() => {
    testFirestoreConnection().then(setFirestoreConnected);
  }, []);

  // Public catalog fetch (falls back cleanly to labeled seed catalog if empty)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const catSnap = await getDocs(query(collection(db, 'menu_categories'), limit(20)));
        if (!cancelled && !catSnap.empty) {
          setCategories(catSnap.docs.map((d) => d.data() as MenuCategory));
        }
        const itemSnap = await getDocs(query(collection(db, 'menu_items'), limit(100)));
        if (!cancelled && !itemSnap.empty) {
          setMenuItems(itemSnap.docs.map((d) => d.data() as MenuItem));
        }
        const tableSnap = await getDocs(query(collection(db, 'restaurant_tables'), limit(50)));
        if (!cancelled && !tableSnap.empty) {
          setTables(tableSnap.docs.map((d) => d.data() as RestaurantTable));
        }
      } catch {
        // Keep clearly labeled demo catalog when Firestore rules/collections are unseeded
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setFirebaseRole(null);
        setProfile(null);
        setAuthReady(true);
        return;
      }

      setDemoRole(null);
      let resolvedRole: UserRole =
        user.email === ADMIN_BOOTSTRAP_EMAIL && user.emailVerified ? 'ADMIN' : 'CUSTOMER';

      try {
        const adminDoc = await getDoc(doc(db, 'admins', user.uid));
        if (adminDoc.exists()) resolvedRole = 'ADMIN';
      } catch {
        // ignore if non-admin
      }

      setFirebaseRole(resolvedRole);

      try {
        const profileRef = doc(db, 'profiles', user.uid);
        const snap = await getDoc(profileRef);
        const now = new Date().toISOString();
        if (snap.exists()) {
          setProfile(snap.data() as Profile);
        } else {
          const newProfile: Profile = {
            uid: user.uid,
            fullName: user.displayName || user.email?.split('@')[0] || 'Guest',
            email: user.email || '',
            phone: '',
            address: '',
            role: resolvedRole === 'ADMIN' ? 'CUSTOMER' : 'CUSTOMER',
            createdAt: now,
            updatedAt: now,
          };
          if (user.emailVerified) {
            await setDoc(profileRef, newProfile);
          }
          setProfile({ ...newProfile, role: resolvedRole });
        }

        // Load authorized records
        if (resolvedRole === 'ADMIN') {
          const [ordSnap, rsvSnap] = await Promise.all([
            getDocs(query(collection(db, 'orders'), limit(50))),
            getDocs(query(collection(db, 'reservations'), limit(50))),
          ]);
          if (!ordSnap.empty) {
            setOrders(ordSnap.docs.map((d) => ({ ...(d.data() as Order), items: [] })));
          }
          if (!rsvSnap.empty) {
            setReservations(rsvSnap.docs.map((d) => d.data() as Reservation));
          }
        } else {
          const [ordSnap, rsvSnap] = await Promise.all([
            getDocs(query(collection(db, 'orders'), where('customerId', '==', user.uid), limit(50))),
            getDocs(query(collection(db, 'reservations'), where('customerId', '==', user.uid), limit(50))),
          ]);
          setOrders(ordSnap.docs.map((d) => ({ ...(d.data() as Order), items: [] })));
          setReservations(rsvSnap.docs.map((d) => d.data() as Reservation));
        }
      } catch (err) {
        console.warn('Authenticated sync skipped:', err);
      }

      setAuthReady(true);
    });
    return unsub;
  }, []);

  const activeRole: UserRole | null = firebaseUser ? firebaseRole : demoRole;
  const isDemoMode = !firebaseUser;

  const appendAudit = useCallback(
    async (
      action: string,
      entityType: string,
      entityId: string,
      summary: string,
      actorRole: AuditLog['actorRole'] = activeRole ?? 'SYSTEM',
    ) => {
      const entry: AuditLog = {
        id: makeId('aud'),
        actorId: firebaseUser?.uid ?? (demoRole ? `demo-${demoRole.toLowerCase()}` : 'system'),
        actorName: firebaseUser?.displayName ?? (demoRole ? `Demo ${demoRole}` : 'System'),
        actorRole,
        action,
        entityType,
        entityId,
        summary,
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => [entry, ...prev]);

      if (firebaseUser?.emailVerified) {
        try {
          await setDoc(doc(db, 'audit_logs', entry.id), entry);
        } catch (err) {
          console.warn('Audit log write skipped:', err);
        }
      }
    },
    [activeRole, demoRole, firebaseUser],
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in with Google.', 'success');
    } catch (error) {
      notify(
        error instanceof Error ? `Sign-in failed: ${error.message}` : 'Unable to sign in.',
        'error',
      );
    }
  }, [notify]);

  const signOutAll = useCallback(async () => {
    setDemoRole(null);
    if (firebaseUser) {
      await signOut(auth);
    }
    notify('Signed out.', 'info');
  }, [firebaseUser, notify]);

  const enterDemoRole = useCallback(
    (role: UserRole) => {
      setDemoRole(role);
      setProfile({
        uid: role === 'ADMIN' ? 'demo-admin' : 'demo-customer',
        fullName: role === 'ADMIN' ? 'Budi Hartono (Demo Admin)' : 'Raka Pratama (Demo Customer)',
        email: role === 'ADMIN' ? 'admin-demo@ayampenyet88.local' : 'raka-demo@ayampenyet88.local',
        phone: '081234567890',
        address: 'Jl. Jenderal Soedirman No. 45, Purwokerto',
        role,
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-30T00:00:00Z',
      });
      notify(`Viewing ${role === 'ADMIN' ? 'Admin' : 'Customer'} workspace in Demo Preview mode.`, 'info');
    },
    [notify],
  );

  const updateProfile = useCallback(
    async (patch: Pick<Profile, 'fullName' | 'phone' | 'address'>) => {
      if (!profile) return;
      const updated: Profile = { ...profile, ...patch, updatedAt: new Date().toISOString() };
      setProfile(updated);
      if (firebaseUser?.emailVerified) {
        try {
          await updateDoc(doc(db, 'profiles', firebaseUser.uid), {
            fullName: patch.fullName,
            phone: patch.phone,
            address: patch.address,
            updatedAt: updated.updatedAt,
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `profiles/${firebaseUser.uid}`);
        }
      }
      notify('Profile updated.', 'success');
    },
    [firebaseUser, notify, profile],
  );

  // Cart helpers
  const addToCart = useCallback(
    (menuItemId: string, qty = 1) => {
      const target = menuItems.find((m) => m.id === menuItemId);
      if (!target || !target.available) {
        notify('This menu item is currently unavailable.', 'warning');
        return;
      }
      setCart((prev) => {
        const existing = prev.find((c) => c.menuItemId === menuItemId);
        if (existing) {
          return prev.map((c) =>
            c.menuItemId === menuItemId ? { ...c, quantity: Math.min(99, c.quantity + qty) } : c,
          );
        }
        return [...prev, { menuItemId, quantity: Math.min(99, qty) }];
      });
      notify(`Added "${target.name}" to cart.`, 'success');
    },
    [menuItems, notify],
  );

  const updateCartQty = useCallback((menuItemId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((c) => c.menuItemId !== menuItemId));
      return;
    }
    setCart((prev) =>
      prev.map((c) => (c.menuItemId === menuItemId ? { ...c, quantity: Math.min(99, qty) } : c)),
    );
  }, []);

  const removeFromCart = useCallback((menuItemId: string) => {
    setCart((prev) => prev.filter((c) => c.menuItemId !== menuItemId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);
  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  // Menu Management
  const saveMenuItem = useCallback(
    async (item: MenuItem) => {
      setMenuItems((prev) => {
        const exists = prev.some((m) => m.id === item.id);
        return exists ? prev.map((m) => (m.id === item.id ? item : m)) : [item, ...prev];
      });
      if (firebaseUser?.emailVerified && firebaseRole === 'ADMIN') {
        try {
          await setDoc(doc(db, 'menu_items', item.id), item);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `menu_items/${item.id}`);
        }
      }
      await appendAudit('MENU_SAVED', 'menu_item', item.id, `Saved menu item "${item.name}".`);
      notify(`Saved "${item.name}".`, 'success');
    },
    [appendAudit, firebaseRole, firebaseUser, notify],
  );

  const deleteMenuItem = useCallback(
    async (id: string) => {
      const target = menuItems.find((m) => m.id === id);
      setMenuItems((prev) => prev.filter((m) => m.id !== id));
      await appendAudit('MENU_REMOVED', 'menu_item', id, `Removed menu item "${target?.name ?? id}".`);
      notify('Menu item removed.', 'info');
    },
    [appendAudit, menuItems, notify],
  );

  // Ordering
  const placeOrder = useCallback(
    async (input: {
      customerName: string;
      customerPhone: string;
      orderType: OrderType;
      tableNumber?: string;
      paymentMethod: 'QRIS' | 'BANK_TRANSFER' | 'CASH' | 'EWALLET';
      notes: string;
    }): Promise<Order> => {
      if (submittingOrderRef.current) {
        throw new Error('Your order is already being submitted.');
      }
      submittingOrderRef.current = true;
      try {
        const orderId = makeId('ord');
        // Server-side price validation
        const response = await fetch('/api/orders/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: cart,
            orderType: input.orderType,
            tableNumber: input.tableNumber,
            menuCatalog: menuItems,
            taxRate: settings.taxRate,
          }),
        });
        const serverValidated = await response.json();
        if (!response.ok) {
          throw new Error(serverValidated.error || 'Server price validation failed.');
        }

        const localCheck = calculateOrderTotals(cart, menuItems, settings.taxRate, orderId);
        const now = new Date().toISOString();
        const orderNumber = generateOrderNumber(orders.length + 1);
        const customerId = firebaseUser?.uid ?? profile?.uid ?? 'demo-customer';

        const newOrder: Order = {
          id: orderId,
          orderNumber,
          customerId,
          customerName: input.customerName.trim(),
          customerPhone: input.customerPhone.trim(),
          orderType: input.orderType,
          tableNumber: input.orderType === 'DINE_IN' ? input.tableNumber || 'T1' : undefined,
          status: 'PENDING',
          subtotal: serverValidated.subtotal ?? localCheck.subtotal,
          taxAmount: serverValidated.taxAmount ?? localCheck.taxAmount,
          totalAmount: serverValidated.totalAmount ?? localCheck.totalAmount,
          paymentStatus: input.paymentMethod === 'CASH' ? 'UNPAID' : 'PENDING_VERIFICATION',
          paymentMethod: input.paymentMethod,
          notes: input.notes.trim(),
          items: localCheck.items,
          deductedInventory: false,
          bookkept: false,
          createdAt: now,
          updatedAt: now,
        };

        const paymentRec: PaymentRecord = {
          id: makeId('pay'),
          sourceType: 'ORDER',
          sourceId: orderId,
          sourceRef: orderNumber,
          customerId,
          customerName: newOrder.customerName,
          amount: newOrder.totalAmount,
          method: input.paymentMethod,
          status: 'PENDING',
          proofNote:
            input.paymentMethod === 'CASH'
              ? 'Pay at cashier counter'
              : `${input.paymentMethod} payment submitted for admin verification`,
          createdAt: now,
        };

        if (firebaseUser?.emailVerified) {
          const { items: _omitItems, ...orderDoc } = newOrder;
          await setDoc(doc(db, 'orders', orderId), orderDoc);
          for (const line of newOrder.items) {
            await setDoc(doc(db, 'orders', orderId, 'items', line.id), line);
          }
          await setDoc(doc(db, 'payments', paymentRec.id), paymentRec);
        }

        setOrders((prev) => [newOrder, ...prev]);
        setPayments((prev) => [paymentRec, ...prev]);
        clearCart();
        await appendAudit(
          'ORDER_CREATED',
          'order',
          orderId,
          `Created ${newOrder.orderType} order ${orderNumber} totaling IDR ${newOrder.totalAmount.toLocaleString('id-ID')}.`,
        );
        notify(`Order ${orderNumber} placed.`, 'success');
        return newOrder;
      } finally {
        submittingOrderRef.current = false;
      }
    },
    [appendAudit, cart, clearCart, firebaseUser, menuItems, notify, orders.length, profile?.uid, settings.taxRate],
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, nextStatus: OrderStatus) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;

      let updatedDeducted = target.deductedInventory;
      let updatedBookkept = target.bookkept;
      const now = new Date().toISOString();

      // Transactional recipe deduction on COMPLETED
      if (nextStatus === 'COMPLETED' && !target.deductedInventory) {
        const calc = computeRecipeDeductions(target.items, recipes, ingredients);
        if (calc.hasNegativeStock && !settings.allowNegativeStockOverride) {
          notify(
            `Cannot complete order: insufficient stock for ${calc.deductions
              .filter((d) => d.wouldBeNegative)
              .map((d) => d.ingredientName)
              .join(', ')}. Restock or enable override in Settings.`,
            'error',
          );
          return;
        }
        if (calc.deductions.length > 0) {
          setIngredients((prev) =>
            prev.map((ing) => {
              const hit = calc.deductions.find((d) => d.ingredientId === ing.id);
              return hit ? { ...ing, quantity: hit.projectedQty, updatedAt: now } : ing;
            }),
          );
          const newMoves: InventoryMovement[] = calc.deductions.map((d) => ({
            id: makeId('mov'),
            ingredientId: d.ingredientId,
            ingredientName: d.ingredientName,
            movementType: 'RECIPE_USAGE',
            quantityDelta: -d.requiredQty,
            referenceId: target.orderNumber,
            reason: `Recipe deduction on completed order ${target.orderNumber}`,
            actor: 'System',
            createdAt: now,
          }));
          setMovements((prev) => [...newMoves, ...prev]);
        }
        updatedDeducted = true;
      }

      // Automated idempotent bookkeeping entry on COMPLETED
      if (nextStatus === 'COMPLETED' && !target.bookkept) {
        const entry: BookkeepingEntry = {
          id: makeId('bk'),
          dedupeKey: `ORDER:${target.id}`,
          entryType: 'REVENUE',
          category: 'Sales Revenue',
          description: `Completed order ${target.orderNumber}`,
          amount: target.totalAmount,
          sourceType: 'ORDER',
          sourceId: target.id,
          dataClass: target.paymentStatus === 'VERIFIED' ? 'VERIFIED' : 'ESTIMATED',
          date: target.createdAt.slice(0, 10),
          createdAt: now,
        };
        setBookkeeping((prev) => appendBookkeepingIdempotent(prev, entry).entries);
        updatedBookkept = true;
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: nextStatus,
                deductedInventory: updatedDeducted,
                bookkept: updatedBookkept,
                updatedAt: now,
              }
            : o,
        ),
      );

      if (firebaseUser?.emailVerified && firebaseRole === 'ADMIN') {
        try {
          await updateDoc(doc(db, 'orders', orderId), {
            status: nextStatus,
            deductedInventory: updatedDeducted,
            bookkept: updatedBookkept,
            updatedAt: now,
          });
        } catch (err) {
          console.warn('Firestore order update skipped:', err);
        }
      }

      await appendAudit(
        'ORDER_STATUS_UPDATED',
        'order',
        orderId,
        `Order ${target.orderNumber} changed from ${target.status} to ${nextStatus}.`,
      );
      notify(`Order ${target.orderNumber} marked ${nextStatus}.`, 'success');
    },
    [appendAudit, firebaseRole, firebaseUser, ingredients, notify, orders, recipes, settings.allowNegativeStockOverride],
  );

  const verifyOrderPayment = useCallback(
    async (orderId: string, status: 'VERIFIED' | 'REFUNDED') => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      const now = new Date().toISOString();
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, paymentStatus: status, updatedAt: now } : o)),
      );
      setPayments((prev) =>
        prev.map((p) =>
          p.sourceType === 'ORDER' && p.sourceId === orderId
            ? { ...p, status: status === 'VERIFIED' ? 'VERIFIED' : 'REJECTED', verifiedBy: profile?.fullName ?? 'Admin' }
            : p,
        ),
      );
      await appendAudit(
        'PAYMENT_VERIFIED',
        'order',
        orderId,
        `Manually marked payment for ${target.orderNumber} as ${status}.`,
        'ADMIN',
      );
      notify(`Payment for ${target.orderNumber} updated to ${status}.`, 'success');
    },
    [appendAudit, notify, orders, profile?.fullName],
  );

  // Reservations
  const createReservation = useCallback(
    async (input: {
      customerName: string;
      customerPhone: string;
      tableId: string;
      date: string;
      timeSlot: string;
      guests: number;
      proofNote: string;
      proofFileName?: string;
      notes: string;
    }): Promise<Reservation> => {
      const tbl = tables.find((t) => t.id === input.tableId);
      if (!tbl) throw new Error('Selected table does not exist.');
      if (input.guests > tbl.capacity) {
        throw new Error(`Table ${tbl.label} seats up to ${tbl.capacity} guests.`);
      }

      const resp = await fetch('/api/reservations/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableId: input.tableId,
          date: input.date,
          timeSlot: input.timeSlot,
          guests: input.guests,
          existingReservations: reservations,
          depositPerGuest: settings.reservationDepositPerGuest,
          minDeposit: settings.minDepositAmount,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.available) {
        throw new Error(data.error || 'Selected table slot is unavailable.');
      }

      if (hasReservationConflict(reservations, input.tableId, input.date, input.timeSlot)) {
        throw new Error('This table is already reserved for that time slot.');
      }

      const id = makeId('rsv');
      const code = generateReservationCode(reservations.length + 101);
      const now = new Date().toISOString();
      const customerId = firebaseUser?.uid ?? profile?.uid ?? 'demo-customer';

      const rec: Reservation = {
        id,
        reservationCode: code,
        customerId,
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        tableId: tbl.id,
        tableLabel: tbl.label,
        date: input.date,
        timeSlot: input.timeSlot,
        guests: input.guests,
        depositAmount: data.depositAmount,
        depositStatus: input.proofNote.trim() || input.proofFileName ? 'PENDING_VERIFICATION' : 'UNPAID',
        proofNote: input.proofNote.trim(),
        proofFileName: input.proofFileName,
        status: 'PENDING',
        notes: input.notes.trim(),
        createdAt: now,
        updatedAt: now,
      };

      const pay: PaymentRecord = {
        id: makeId('pay'),
        sourceType: 'RESERVATION',
        sourceId: id,
        sourceRef: code,
        customerId,
        customerName: rec.customerName,
        amount: rec.depositAmount,
        method: 'BANK_TRANSFER',
        status: 'PENDING',
        proofNote: rec.proofFileName ? `Proof file: ${rec.proofFileName} (${rec.proofNote})` : rec.proofNote || 'Awaiting deposit proof',
        createdAt: now,
      };

      if (firebaseUser?.emailVerified) {
        await setDoc(doc(db, 'reservations', id), rec);
        await setDoc(doc(db, 'payments', pay.id), pay);
      }

      setReservations((prev) => [rec, ...prev]);
      setPayments((prev) => [pay, ...prev]);
      await appendAudit('RESERVATION_CREATED', 'reservation', id, `Created reservation ${code} for ${tbl.label} on ${input.date} at ${input.timeSlot}.`);
      notify(`Reservation ${code} submitted.`, 'success');
      return rec;
    },
    [appendAudit, firebaseUser, notify, profile?.uid, reservations, settings.minDepositAmount, settings.reservationDepositPerGuest, tables],
  );

  const verifyReservationDeposit = useCallback(
    async (reservationId: string, verified: boolean) => {
      const target = reservations.find((r) => r.id === reservationId);
      if (!target) return;
      const now = new Date().toISOString();
      setReservations((prev) =>
        prev.map((r) =>
          r.id === reservationId
            ? {
                ...r,
                depositStatus: verified ? 'VERIFIED' : 'REJECTED',
                status: verified ? 'CONFIRMED' : 'REJECTED',
                updatedAt: now,
              }
            : r,
        ),
      );
      setPayments((prev) =>
        prev.map((p) =>
          p.sourceType === 'RESERVATION' && p.sourceId === reservationId
            ? { ...p, status: verified ? 'VERIFIED' : 'REJECTED', verifiedBy: profile?.fullName ?? 'Admin' }
            : p,
        ),
      );
      if (verified) {
        setTables((prev) =>
          prev.map((t) => (t.id === target.tableId ? { ...t, status: 'reserved' } : t)),
        );
      }
      await appendAudit(
        'RESERVATION_DEPOSIT_REVIEWED',
        'reservation',
        reservationId,
        `Deposit for ${target.reservationCode} manually ${verified ? 'VERIFIED & confirmed' : 'REJECTED'}.`,
        'ADMIN',
      );
      notify(`Reservation ${target.reservationCode} deposit ${verified ? 'verified' : 'rejected'}.`, verified ? 'success' : 'warning');
    },
    [appendAudit, notify, profile?.fullName, reservations],
  );

  const updateReservationStatus = useCallback(
    async (reservationId: string, nextStatus: ReservationStatus) => {
      const target = reservations.find((r) => r.id === reservationId);
      if (!target) return;
      const now = new Date().toISOString();
      setReservations((prev) =>
        prev.map((r) => (r.id === reservationId ? { ...r, status: nextStatus, updatedAt: now } : r)),
      );
      if (nextStatus === 'SEATED') {
        setTables((prev) => prev.map((t) => (t.id === target.tableId ? { ...t, status: 'occupied' } : t)));
      } else if (nextStatus === 'COMPLETED' || nextStatus === 'CANCELLED' || nextStatus === 'REJECTED') {
        setTables((prev) => prev.map((t) => (t.id === target.tableId ? { ...t, status: 'available' } : t)));
      }
      await appendAudit('RESERVATION_STATUS', 'reservation', reservationId, `Reservation ${target.reservationCode} marked ${nextStatus}.`);
      notify(`Reservation ${target.reservationCode} updated to ${nextStatus}.`, 'info');
    },
    [appendAudit, notify, reservations],
  );

  const saveFloorPlan = useCallback(
    async (nextTables: RestaurantTable[], layoutName?: string) => {
      const now = new Date().toISOString();
      setTables(nextTables);
      const nextMeta: TableLayoutMeta = {
        ...layoutMeta,
        name: layoutName || layoutMeta.name,
        isSample: false,
        updatedAt: now,
      };
      setLayoutMeta(nextMeta);
      if (firebaseUser?.emailVerified && firebaseRole === 'ADMIN') {
        try {
          await setDoc(doc(db, 'table_layouts', nextMeta.id), nextMeta);
          for (const t of nextTables) {
            await setDoc(doc(db, 'restaurant_tables', t.id), t);
          }
        } catch (err) {
          console.warn('Firestore floor plan write skipped:', err);
        }
      }
      await appendAudit('FLOOR_PLAN_SAVED', 'table_layout', nextMeta.id, `Saved layout "${nextMeta.name}" with ${nextTables.length} tables.`);
      notify('Floor plan layout saved.', 'success');
    },
    [appendAudit, firebaseRole, firebaseUser, layoutMeta, notify],
  );

  // Inventory & Recipes
  const saveIngredient = useCallback(
    async (ingredient: Ingredient) => {
      const stamped = { ...ingredient, updatedAt: new Date().toISOString() };
      setIngredients((prev) => {
        const exists = prev.some((i) => i.id === ingredient.id);
        return exists ? prev.map((i) => (i.id === ingredient.id ? stamped : i)) : [stamped, ...prev];
      });
      await appendAudit('INGREDIENT_SAVED', 'ingredient', ingredient.id, `Saved ingredient "${ingredient.name}" (${ingredient.quantity} ${ingredient.unit}).`);
      notify(`Saved ingredient "${ingredient.name}".`, 'success');
    },
    [appendAudit, notify],
  );

  const adjustIngredientStock = useCallback(
    async (input: {
      ingredientId: string;
      movementType: 'PURCHASE' | 'ADJUSTMENT';
      quantityDelta: number;
      reason: string;
      recordExpense?: boolean;
    }) => {
      const target = ingredients.find((i) => i.id === input.ingredientId);
      if (!target) return;
      const nextQty = Number((target.quantity + input.quantityDelta).toFixed(3));
      if (nextQty < 0 && !settings.allowNegativeStockOverride) {
        notify('Negative inventory blocked. Enable override in Settings only when explicitly authorized.', 'error');
        return;
      }
      const now = new Date().toISOString();
      setIngredients((prev) =>
        prev.map((i) => (i.id === target.id ? { ...i, quantity: nextQty, updatedAt: now } : i)),
      );
      const mov: InventoryMovement = {
        id: makeId('mov'),
        ingredientId: target.id,
        ingredientName: target.name,
        movementType: input.movementType,
        quantityDelta: input.quantityDelta,
        referenceId: input.movementType === 'PURCHASE' ? `PO-${Date.now().toString().slice(-5)}` : 'MANUAL-ADJ',
        reason: input.reason.trim() || input.movementType,
        actor: profile?.fullName ?? 'Admin',
        createdAt: now,
      };
      setMovements((prev) => [mov, ...prev]);

      if (input.movementType === 'PURCHASE' && input.recordExpense && input.quantityDelta > 0) {
        const expId = makeId('exp');
        const cost = Math.round(input.quantityDelta * target.unitCost);
        const exp: ExpenseRecord = {
          id: expId,
          category: 'INGREDIENT_PURCHASE',
          description: `Stock purchase: ${input.quantityDelta} ${target.unit} ${target.name}`,
          amount: cost,
          date: now.slice(0, 10),
          dataClass: 'ESTIMATED',
          recordedBy: profile?.fullName ?? 'Admin',
          createdAt: now,
        };
        setExpenses((prev) => [exp, ...prev]);
        setBookkeeping((prev) =>
          appendBookkeepingIdempotent(prev, {
            id: makeId('bk'),
            dedupeKey: `EXPENSE:${expId}`,
            entryType: 'COGS_PURCHASE',
            category: 'Ingredient Purchase',
            description: exp.description,
            amount: cost,
            sourceType: 'EXPENSE',
            sourceId: expId,
            dataClass: 'ESTIMATED',
            date: exp.date,
            createdAt: now,
          }).entries,
        );
      }

      await appendAudit('INVENTORY_ADJUSTED', 'ingredient', target.id, `${input.movementType}: ${input.quantityDelta >= 0 ? '+' : ''}${input.quantityDelta} ${target.unit} ${target.name}.`);
      notify(`Updated stock for ${target.name}.`, 'success');
    },
    [appendAudit, ingredients, notify, profile?.fullName, settings.allowNegativeStockOverride],
  );

  const saveRecipe = useCallback(
    async (entry: RecipeEntry) => {
      setRecipes((prev) => {
        const exists = prev.some((r) => r.id === entry.id);
        return exists ? prev.map((r) => (r.id === entry.id ? entry : r)) : [...prev, entry];
      });
      await appendAudit('RECIPE_UPDATED', 'recipe', entry.id, `Updated recipe ingredient link for ${entry.menuItemId}.`);
      notify('Recipe updated.', 'success');
    },
    [appendAudit, notify],
  );

  const deleteRecipe = useCallback(
    async (recipeId: string) => {
      setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
      notify('Recipe link removed.', 'info');
    },
    [notify],
  );

  const recordDamagedGood = useCallback(
    async (input: { ingredientId: string; quantity: number; reason: string; recordedDate: string }) => {
      const target = ingredients.find((i) => i.id === input.ingredientId);
      if (!target) return;
      const nextQty = Number((target.quantity - input.quantity).toFixed(3));
      if (nextQty < 0 && !settings.allowNegativeStockOverride) {
        notify('Recorded damage exceeds available stock. Adjust stock first or authorize override in Settings.', 'error');
        return;
      }
      const now = new Date().toISOString();
      const estimatedCost = Math.round(input.quantity * target.unitCost);
      const dmgId = makeId('dmg');
      const dmg: DamagedGood = {
        id: dmgId,
        ingredientId: target.id,
        ingredientName: target.name,
        quantity: input.quantity,
        unit: target.unit,
        estimatedCost,
        reason: input.reason.trim(),
        recordedDate: input.recordedDate,
        disposalStatus: 'PENDING_INSPECTION',
        recordedBy: profile?.fullName ?? 'Admin',
        createdAt: now,
      };
      setIngredients((prev) =>
        prev.map((i) => (i.id === target.id ? { ...i, quantity: nextQty, updatedAt: now } : i)),
      );
      setDamagedGoods((prev) => [dmg, ...prev]);
      setMovements((prev) => [
        {
          id: makeId('mov'),
          ingredientId: target.id,
          ingredientName: target.name,
          movementType: 'DAMAGE',
          quantityDelta: -input.quantity,
          referenceId: dmgId,
          reason: input.reason.trim(),
          actor: profile?.fullName ?? 'Admin',
          createdAt: now,
        },
        ...prev,
      ]);
      setBookkeeping((prev) =>
        appendBookkeepingIdempotent(prev, {
          id: makeId('bk'),
          dedupeKey: `DAMAGE:${dmgId}`,
          entryType: 'WASTE_LOSS',
          category: 'Damaged Goods',
          description: `Recorded loss: ${input.quantity} ${target.unit} ${target.name}`,
          amount: estimatedCost,
          sourceType: 'DAMAGED_GOOD',
          sourceId: dmgId,
          dataClass: 'ESTIMATED',
          date: input.recordedDate,
          createdAt: now,
        }).entries,
      );
      await appendAudit('DAMAGE_RECORDED', 'damaged_good', dmgId, `Logged ${input.quantity} ${target.unit} ${target.name} damaged (est. IDR ${estimatedCost.toLocaleString('id-ID')}). Awaiting human inspection.`);
      notify('Damaged good logged for human inspection and loss tracking.', 'warning');
    },
    [appendAudit, ingredients, notify, profile?.fullName, settings.allowNegativeStockOverride],
  );

  const updateDisposalStatus = useCallback(
    async (damageId: string, nextStatus: DisposalStatus) => {
      setDamagedGoods((prev) =>
        prev.map((d) => (d.id === damageId ? { ...d, disposalStatus: nextStatus } : d)),
      );
      await appendAudit('DISPOSAL_STATUS', 'damaged_good', damageId, `Human reviewer set disposal status to ${nextStatus}.`);
      notify(`Disposal status updated to ${nextStatus}.`, 'success');
    },
    [appendAudit, notify],
  );

  // Expenses & Bookkeeping (append-only, never silently overwritten)
  const recordExpense = useCallback(
    async (input: {
      category: ExpenseCategory;
      description: string;
      amount: number;
      date: string;
      dataClass: DataClassification;
    }) => {
      const now = new Date().toISOString();
      const id = makeId('exp');
      const exp: ExpenseRecord = {
        id,
        ...input,
        recordedBy: profile?.fullName ?? 'Admin',
        createdAt: now,
      };
      setExpenses((prev) => [exp, ...prev]);
      setBookkeeping((prev) =>
        appendBookkeepingIdempotent(prev, {
          id: makeId('bk'),
          dedupeKey: `EXPENSE:${id}`,
          entryType: input.category === 'INGREDIENT_PURCHASE' ? 'COGS_PURCHASE' : 'OPERATING_EXPENSE',
          category: input.category.replace(/_/g, ' '),
          description: input.description,
          amount: input.amount,
          sourceType: 'EXPENSE',
          sourceId: id,
          dataClass: input.dataClass,
          date: input.date,
          createdAt: now,
        }).entries,
      );
      await appendAudit('EXPENSE_RECORDED', 'expense', id, `Recorded ${input.category} expense of IDR ${input.amount.toLocaleString('id-ID')}.`);
      notify('Expense recorded to ledger.', 'success');
    },
    [appendAudit, notify, profile?.fullName],
  );

  const recordBookkeepingCorrection = useCallback(
    async (input: {
      entryType: BookkeepingEntry['entryType'];
      category: string;
      description: string;
      amount: number;
      dataClass: DataClassification;
      date: string;
    }) => {
      const now = new Date().toISOString();
      const id = makeId('bk');
      const entry: BookkeepingEntry = {
        id,
        dedupeKey: `ADJ:${id}`,
        entryType: input.entryType,
        category: input.category,
        description: `[Correction] ${input.description}`,
        amount: input.amount,
        sourceType: 'ADJUSTMENT',
        sourceId: id,
        dataClass: input.dataClass,
        date: input.date,
        createdAt: now,
      };
      setBookkeeping((prev) => [entry, ...prev]);
      await appendAudit('LEDGER_CORRECTION', 'bookkeeping', id, `Appended ledger correction entry: ${input.description} (IDR ${input.amount.toLocaleString('id-ID')}).`, 'ADMIN');
      notify('Ledger correction appended with audit log.', 'success');
    },
    [appendAudit, notify],
  );

  // AI Agent tasks & human approval workflow
  const runAiAgentTask = useCallback(
    async (taskType: AiTaskType, instruction?: string): Promise<AiTask> => {
      const res = await fetch('/api/ai/agent/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskType,
          instruction,
          snapshot: { orders, ingredients, damagedGoods, bookkeeping, reservations, tables },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Agent task failed.');
      }

      const taskId = makeId('ait');
      const task: AiTask = {
        id: taskId,
        taskType,
        title: taskType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        status: data.requiresApproval ? 'AWAITING_APPROVAL' : 'COMPLETED',
        summary: data.summary,
        requiresApproval: Boolean(data.requiresApproval),
        requestedBy: profile?.fullName ?? 'Admin',
        source: data.source,
        createdAt: data.executedAt || new Date().toISOString(),
      };
      setAiTasks((prev) => [task, ...prev]);

      if (data.proposal) {
        const approval: AiApproval = {
          id: makeId('app'),
          taskId,
          proposalType: taskType,
          title: data.proposal.title,
          rationale: data.proposal.rationale,
          proposedAction: data.proposal.proposedAction,
          status: 'PENDING',
          createdAt: task.createdAt,
        };
        setAiApprovals((prev) => [approval, ...prev]);
      }

      await appendAudit(
        'AI_AGENT_TASK',
        'ai_task',
        taskId,
        `Executed agent task ${taskType} (${data.source}). Approval required: ${data.requiresApproval ? 'Yes' : 'No'}.`,
        'AI_AGENT',
      );
      notify(`Agent task "${task.title}" completed.`, 'success');
      return task;
    },
    [appendAudit, bookkeeping, damagedGoods, ingredients, notify, orders, profile?.fullName, reservations, tables],
  );

  const reviewAiApproval = useCallback(
    async (approvalId: string, decision: 'APPROVED' | 'REJECTED') => {
      const target = aiApprovals.find((a) => a.id === approvalId);
      if (!target) return;
      const now = new Date().toISOString();
      setAiApprovals((prev) =>
        prev.map((a) =>
          a.id === approvalId
            ? { ...a, status: decision, reviewedBy: profile?.fullName ?? 'Admin', reviewedAt: now }
            : a,
        ),
      );
      setAiTasks((prev) =>
        prev.map((t) => (t.id === target.taskId ? { ...t, status: decision } : t)),
      );
      await appendAudit(
        'AI_APPROVAL_REVIEWED',
        'ai_approval',
        approvalId,
        `Admin ${decision} AI proposal "${target.title}".`,
        'ADMIN',
      );
      notify(`Proposal ${decision.toLowerCase()}.`, decision === 'APPROVED' ? 'success' : 'info');
    },
    [aiApprovals, appendAudit, notify, profile?.fullName],
  );

  const saveSettings = useCallback(
    async (next: RestaurantSettings) => {
      setSettings(next);
      if (firebaseUser?.emailVerified && firebaseRole === 'ADMIN') {
        try {
          await setDoc(doc(db, 'settings', 'general'), next);
        } catch (err) {
          console.warn('Settings save skipped:', err);
        }
      }
      await appendAudit('SETTINGS_UPDATED', 'settings', 'general', 'Updated restaurant configuration and deposit policies.', 'ADMIN');
      notify('Settings saved.', 'success');
    },
    [appendAudit, firebaseRole, firebaseUser, notify],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      firebaseUser,
      authReady,
      demoRole,
      activeRole,
      isDemoMode,
      profile,
      signInWithGoogle,
      signOutAll,
      enterDemoRole,
      updateProfile,
      firestoreConnected,
      categories,
      menuItems,
      orders,
      payments,
      tables,
      layoutMeta,
      reservations,
      ingredients,
      recipes,
      movements,
      damagedGoods,
      expenses,
      bookkeeping,
      aiTasks,
      aiApprovals,
      auditLogs,
      settings,
      cart,
      cartCount,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      saveMenuItem,
      deleteMenuItem,
      placeOrder,
      updateOrderStatus,
      verifyOrderPayment,
      createReservation,
      verifyReservationDeposit,
      updateReservationStatus,
      saveFloorPlan,
      saveIngredient,
      adjustIngredientStock,
      saveRecipe,
      deleteRecipe,
      recordDamagedGood,
      updateDisposalStatus,
      recordExpense,
      recordBookkeepingCorrection,
      runAiAgentTask,
      reviewAiApproval,
      saveSettings,
      toasts,
      notify,
      dismissToast,
    }),
    [
      firebaseUser,
      authReady,
      demoRole,
      activeRole,
      isDemoMode,
      profile,
      signInWithGoogle,
      signOutAll,
      enterDemoRole,
      updateProfile,
      firestoreConnected,
      categories,
      menuItems,
      orders,
      payments,
      tables,
      layoutMeta,
      reservations,
      ingredients,
      recipes,
      movements,
      damagedGoods,
      expenses,
      bookkeeping,
      aiTasks,
      aiApprovals,
      auditLogs,
      settings,
      cart,
      cartCount,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      saveMenuItem,
      deleteMenuItem,
      placeOrder,
      updateOrderStatus,
      verifyOrderPayment,
      createReservation,
      verifyReservationDeposit,
      updateReservationStatus,
      saveFloorPlan,
      saveIngredient,
      adjustIngredientStock,
      saveRecipe,
      deleteRecipe,
      recordDamagedGood,
      updateDisposalStatus,
      recordExpense,
      recordBookkeepingCorrection,
      runAiAgentTask,
      reviewAiApproval,
      saveSettings,
      toasts,
      notify,
      dismissToast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

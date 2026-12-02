import type { User } from '@supabase/supabase-js';
import { db } from '../db';
import { supabase } from './supabaseClient';
import { detectCurrencyFromIp } from './geoCurrencyService';
import type {
  Product,
  ProductBatch,
  StockHistory,
  SaleTransaction,
  ShopSettings,
  SupportedLanguage,
  StockChangeType,
} from '../types';

export const CURRENT_TERMS_VERSION = '2026-12-v1';

const LAST_USER_STORAGE_KEY = 'retails_gm_last_user_id';
const PENDING_SYNC_STORAGE_KEY = 'retails_gm_pending_sync';

export type CloudSyncState = 'idle' | 'syncing' | 'synced' | 'offline';

type SyncListener = (state: CloudSyncState) => void;
const listeners = new Set<SyncListener>();
let currentSyncState: CloudSyncState = 'idle';
let syncQueue: Promise<void> = Promise.resolve();

function setSyncState(next: CloudSyncState) {
  currentSyncState = next;
  listeners.forEach((fn) => fn(next));
}

export function getCloudSyncState(): CloudSyncState {
  return currentSyncState;
}

export function subscribeCloudSyncState(listener: SyncListener): () => void {
  listeners.add(listener);
  listener(currentSyncState);
  return () => {
    listeners.delete(listener);
  };
}

function enqueueSync(task: () => Promise<void>): Promise<void> {
  syncQueue = syncQueue
    .then(async () => {
      setSyncState('syncing');
      await task();
      localStorage.removeItem(PENDING_SYNC_STORAGE_KEY);
      setSyncState('synced');
    })
    .catch((err) => {
      console.warn('Cloud sync deferred/offline:', err);
      localStorage.setItem(PENDING_SYNC_STORAGE_KEY, 'true');
      setSyncState('offline');
    });
  return syncQueue;
}

function toDbProduct(userId: string, p: Product) {
  return {
    user_id: userId,
    id: p.id,
    name: p.name,
    brand: p.brand || '',
    category: p.category || 'General',
    barcode: p.barcode || '',
    unit: p.unit || 'pack',
    cost_price: Number(p.costPrice) || 0,
    selling_price: Number(p.sellingPrice) || 0,
    min_stock_threshold: Number(p.minStockThreshold) || 0,
    current_stock: Number(p.currentStock) || 0,
    created_at: p.createdAt || new Date().toISOString(),
    updated_at: p.updatedAt || new Date().toISOString(),
  };
}

function fromDbProduct(row: Record<string, any>): Product {
  return {
    id: String(row.id),
    name: String(row.name || ''),
    brand: String(row.brand || ''),
    category: String(row.category || 'General'),
    barcode: String(row.barcode || ''),
    unit: String(row.unit || 'pack'),
    costPrice: Number(row.cost_price) || 0,
    sellingPrice: Number(row.selling_price) || 0,
    minStockThreshold: Number(row.min_stock_threshold) || 5,
    currentStock: Number(row.current_stock) || 0,
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function toDbBatch(userId: string, b: ProductBatch) {
  return {
    user_id: userId,
    id: b.id,
    product_id: b.productId,
    batch_number: b.batchNumber || 'B-01',
    expiry_date: b.expiryDate,
    mfg_date: b.mfgDate || null,
    quantity: Number(b.quantity) || 0,
    initial_quantity: Number(b.initialQuantity) || 0,
    status: b.status || 'active',
    notes: b.notes || null,
    created_at: b.createdAt || new Date().toISOString(),
  };
}

function fromDbBatch(row: Record<string, any>): ProductBatch {
  return {
    id: String(row.id),
    productId: String(row.product_id),
    batchNumber: String(row.batch_number || 'B-01'),
    expiryDate: String(row.expiry_date),
    mfgDate: row.mfg_date ? String(row.mfg_date) : undefined,
    quantity: Number(row.quantity) || 0,
    initialQuantity: Number(row.initial_quantity) || 0,
    status: (row.status as ProductBatch['status']) || 'active',
    notes: row.notes ? String(row.notes) : undefined,
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

function toDbHistory(userId: string, h: StockHistory) {
  return {
    user_id: userId,
    id: h.id,
    product_id: h.productId,
    product_name: h.productName || '',
    batch_number: h.batchNumber || null,
    type: h.type,
    quantity_delta: Number(h.quantityDelta) || 0,
    stock_before: Number(h.stockBefore) || 0,
    stock_after: Number(h.stockAfter) || 0,
    reason: h.reason || '',
    timestamp: h.timestamp || new Date().toISOString(),
  };
}

function fromDbHistory(row: Record<string, any>): StockHistory {
  return {
    id: String(row.id),
    productId: String(row.product_id),
    productName: String(row.product_name || ''),
    batchNumber: row.batch_number ? String(row.batch_number) : undefined,
    type: row.type as StockChangeType,
    quantityDelta: Number(row.quantity_delta) || 0,
    stockBefore: Number(row.stock_before) || 0,
    stockAfter: Number(row.stock_after) || 0,
    reason: String(row.reason || ''),
    timestamp: String(row.timestamp || new Date().toISOString()),
  };
}

function toDbSale(userId: string, s: SaleTransaction) {
  return {
    user_id: userId,
    id: s.id,
    receipt_number: s.receiptNumber,
    items: s.items || [],
    total_amount: Number(s.totalAmount) || 0,
    total_cost: Number(s.totalCost) || 0,
    total_profit: Number(s.totalProfit) || 0,
    payment_method: s.paymentMethod || 'cash',
    customer_name: s.customerName || null,
    timestamp: s.timestamp || new Date().toISOString(),
  };
}

function fromDbSale(row: Record<string, any>): SaleTransaction {
  return {
    id: String(row.id),
    receiptNumber: String(row.receipt_number),
    items: Array.isArray(row.items) ? row.items : [],
    totalAmount: Number(row.total_amount) || 0,
    totalCost: Number(row.total_cost) || 0,
    totalProfit: Number(row.total_profit) || 0,
    paymentMethod: (row.payment_method as SaleTransaction['paymentMethod']) || 'cash',
    customerName: row.customer_name ? String(row.customer_name) : undefined,
    timestamp: String(row.timestamp || new Date().toISOString()),
  };
}

function toDbSettings(
  userId: string,
  s: ShopSettings,
  termsMeta?: { termsAcceptedAt?: string; termsVersion?: string }
) {
  const payload: Record<string, any> = {
    user_id: userId,
    id: s.id || 'default_settings',
    shop_name: s.shopName || '',
    owner_name: s.ownerName || '',
    phone: s.phone || '',
    address: s.address || '',
    currency: s.currency || '₹',
    urgent_expiry_days: Number(s.urgentExpiryDays) || 7,
    warning_expiry_days: Number(s.warningExpiryDays) || 30,
    theme: s.theme === 'dark' ? 'dark' : 'light',
    sound_enabled: Boolean(s.soundEnabled),
    enable_low_stock_alerts: Boolean(s.enableLowStockAlerts),
    is_onboarded: Boolean(s.isOnboarded),
    store_type: s.storeType || 'grocery',
    language: s.language || 'en',
    updated_at: new Date().toISOString(),
  };

  if (termsMeta?.termsAcceptedAt) {
    payload.terms_accepted_at = termsMeta.termsAcceptedAt;
  }
  if (termsMeta?.termsVersion) {
    payload.terms_version = termsMeta.termsVersion;
  }

  return payload;
}

function fromDbSettings(row: Record<string, any>): ShopSettings {
  return {
    id: String(row.id || 'default_settings'),
    shopName: String(row.shop_name || ''),
    ownerName: String(row.owner_name || ''),
    phone: String(row.phone || ''),
    address: String(row.address || ''),
    currency: String(row.currency || '₹'),
    urgentExpiryDays: Number(row.urgent_expiry_days) || 7,
    warningExpiryDays: Number(row.warning_expiry_days) || 30,
    theme: row.theme === 'dark' ? 'dark' : 'light',
    soundEnabled: row.sound_enabled !== false,
    enableLowStockAlerts: row.enable_low_stock_alerts !== false,
    isOnboarded: Boolean(row.is_onboarded),
    storeType: (row.store_type as ShopSettings['storeType']) || 'grocery',
    language: (row.language as SupportedLanguage) || 'en',
  };
}

async function getAuthenticatedUser(): Promise<User | null> {
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

async function upsertChunked(
  table: string,
  rows: Record<string, any>[],
  onConflict: string
) {
  if (rows.length === 0) return;
  const CHUNK_SIZE = 200;
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    const chunk = rows.slice(i, i + CHUNK_SIZE);
    const { error } = await supabase.from(table).upsert(chunk, { onConflict });
    if (error) throw error;
  }
}

export async function clearLocalUserData(): Promise<void> {
  localStorage.removeItem(LAST_USER_STORAGE_KEY);
  localStorage.removeItem(PENDING_SYNC_STORAGE_KEY);
  await db.transaction(
    'rw',
    db.products,
    db.batches,
    db.stockHistory,
    db.sales,
    db.settings,
    async () => {
      await db.products.clear();
      await db.batches.clear();
      await db.stockHistory.clear();
      await db.sales.clear();
      await db.settings.clear();
    }
  );
  setSyncState('idle');
}

export async function pushAllLocalToCloud(userOverride?: User): Promise<void> {
  return enqueueSync(async () => {
    const user = userOverride || (await getAuthenticatedUser());
    if (!user) return;

    const [products, batches, history, sales, settingsList] = await Promise.all([
      db.products.toArray(),
      db.batches.toArray(),
      db.stockHistory.toArray(),
      db.sales.toArray(),
      db.settings.toArray(),
    ]);

    const termsMeta = {
      termsAcceptedAt: user.user_metadata?.terms_accepted_at as string | undefined,
      termsVersion: user.user_metadata?.terms_version as string | undefined,
    };

    if (settingsList.length > 0) {
      await upsertChunked(
        'store_settings',
        [toDbSettings(user.id, settingsList[0], termsMeta)],
        'user_id'
      );
    }

    await upsertChunked(
      'products',
      products.map((p) => toDbProduct(user.id, p)),
      'user_id,id'
    );
    await upsertChunked(
      'product_batches',
      batches.map((b) => toDbBatch(user.id, b)),
      'user_id,id'
    );
    await upsertChunked(
      'stock_history',
      history.map((h) => toDbHistory(user.id, h)),
      'user_id,id'
    );
    await upsertChunked(
      'sales',
      sales.map((s) => toDbSale(user.id, s)),
      'user_id,id'
    );
  });
}

export async function hydrateSessionFromCloud(user: User): Promise<void> {
  setSyncState('syncing');
  try {
    const prevUserId = localStorage.getItem(LAST_USER_STORAGE_KEY);
    const hasPendingSync = localStorage.getItem(PENDING_SYNC_STORAGE_KEY) === 'true';
    localStorage.setItem(LAST_USER_STORAGE_KEY, user.id);

    // Prevent data bleed if another account was previously cached on this device
    if (prevUserId && prevUserId !== user.id) {
      await db.transaction(
        'rw',
        db.products,
        db.batches,
        db.stockHistory,
        db.sales,
        db.settings,
        async () => {
          await db.products.clear();
          await db.batches.clear();
          await db.stockHistory.clear();
          await db.sales.clear();
          await db.settings.clear();
        }
      );
    } else if (prevUserId === user.id && hasPendingSync) {
      await pushAllLocalToCloud(user);
    }

    const [settingsRes, productsRes, batchesRes, historyRes, salesRes] = await Promise.all([
      supabase.from('store_settings').select('*').eq('user_id', user.id).maybeSingle(),
      supabase.from('products').select('*').eq('user_id', user.id),
      supabase.from('product_batches').select('*').eq('user_id', user.id),
      supabase.from('stock_history').select('*').eq('user_id', user.id),
      supabase.from('sales').select('*').eq('user_id', user.id),
    ]);

    if (settingsRes.error) throw settingsRes.error;
    if (productsRes.error) throw productsRes.error;
    if (batchesRes.error) throw batchesRes.error;
    if (historyRes.error) throw historyRes.error;
    if (salesRes.error) throw salesRes.error;

    const cloudSettingsRow = settingsRes.data;
    const cloudProducts = (productsRes.data || []).map(fromDbProduct);
    const cloudBatches = (batchesRes.data || []).map(fromDbBatch);
    const cloudHistory = (historyRes.data || []).map(fromDbHistory);
    const cloudSales = (salesRes.data || []).map(fromDbSale);

    const detectedIpCurrency = await detectCurrencyFromIp();
    const metaStoreName = String(user.user_metadata?.store_name || '').trim();
    const metaOwnerName = String(user.user_metadata?.owner_name || '').trim();
    const resolvedCurrency = detectedIpCurrency || String(user.user_metadata?.currency || '₹');

    const cloudHasData =
      Boolean(cloudSettingsRow) || cloudProducts.length > 0 || cloudSales.length > 0;

    if (cloudHasData) {
      const baseSettings: ShopSettings = cloudSettingsRow
        ? fromDbSettings(cloudSettingsRow)
        : {
            id: 'default_settings',
            shopName: metaStoreName,
            ownerName: metaOwnerName,
            phone: '',
            address: '',
            currency: resolvedCurrency,
            urgentExpiryDays: 7,
            warningExpiryDays: 30,
            theme: 'light',
            soundEnabled: true,
            enableLowStockAlerts: true,
            isOnboarded: Boolean(metaStoreName),
            storeType: 'grocery',
            language: 'en',
          };

      const mergedShopName = baseSettings.shopName.trim() || metaStoreName;
      const mergedOwnerName = baseSettings.ownerName.trim() || metaOwnerName;
      const localSettings: ShopSettings = {
        ...baseSettings,
        shopName: mergedShopName,
        ownerName: mergedOwnerName,
        currency: resolvedCurrency,
        isOnboarded: Boolean(baseSettings.isOnboarded || mergedShopName),
      };

      await db.transaction(
        'rw',
        db.products,
        db.batches,
        db.stockHistory,
        db.sales,
        db.settings,
        async () => {
          await db.products.clear();
          await db.batches.clear();
          await db.stockHistory.clear();
          await db.sales.clear();
          await db.settings.clear();

          await db.settings.put(localSettings);
          if (cloudProducts.length > 0) await db.products.bulkPut(cloudProducts);
          if (cloudBatches.length > 0) await db.batches.bulkPut(cloudBatches);
          if (cloudHistory.length > 0) await db.stockHistory.bulkPut(cloudHistory);
          if (cloudSales.length > 0) await db.sales.bulkPut(cloudSales);
        }
      );

      const settingsNeedSync =
        !cloudSettingsRow ||
        (!cloudSettingsRow.terms_accepted_at && user.user_metadata?.terms_accepted_at) ||
        cloudSettingsRow.currency !== localSettings.currency ||
        cloudSettingsRow.shop_name !== localSettings.shopName ||
        cloudSettingsRow.owner_name !== localSettings.ownerName ||
        cloudSettingsRow.is_onboarded !== localSettings.isOnboarded;

      if (settingsNeedSync) {
        await supabase.from('store_settings').upsert(
          toDbSettings(user.id, localSettings, {
            termsAcceptedAt:
              (user.user_metadata?.terms_accepted_at as string | undefined) ||
              new Date().toISOString(),
            termsVersion:
              (user.user_metadata?.terms_version as string | undefined) || CURRENT_TERMS_VERSION,
          }),
          { onConflict: 'user_id' }
        );
      }
    } else {
      // Fresh cloud account: preserve local legacy data ONLY if there was no prior logged-in user
      const [localSettingsList, localProducts] = await Promise.all([
        db.settings.toArray(),
        db.products.toArray(),
      ]);
      const existingLocalSettings = localSettingsList[0];
      const hasLegacyLocalStore =
        !prevUserId &&
        Boolean(
          existingLocalSettings &&
            ((existingLocalSettings.isOnboarded && existingLocalSettings.shopName) ||
              localProducts.length > 0)
        );

      if (hasLegacyLocalStore && existingLocalSettings) {
        const mergedLegacy: ShopSettings = {
          ...existingLocalSettings,
          shopName: existingLocalSettings.shopName.trim() || metaStoreName,
          ownerName: existingLocalSettings.ownerName.trim() || metaOwnerName,
          currency: resolvedCurrency,
          isOnboarded: Boolean(
            existingLocalSettings.isOnboarded ||
              existingLocalSettings.shopName.trim() ||
              metaStoreName
          ),
        };
        await db.settings.put(mergedLegacy);
        await pushAllLocalToCloud(user);
      } else {
        const initialSettings: ShopSettings = {
          id: 'default_settings',
          shopName: metaStoreName,
          ownerName: metaOwnerName,
          phone: '',
          address: '',
          currency: resolvedCurrency,
          urgentExpiryDays: 7,
          warningExpiryDays: 30,
          theme: 'light',
          soundEnabled: true,
          enableLowStockAlerts: true,
          isOnboarded: Boolean(metaStoreName),
          storeType: 'grocery',
          language: 'en',
        };

        await db.transaction(
          'rw',
          db.products,
          db.batches,
          db.stockHistory,
          db.sales,
          db.settings,
          async () => {
            await db.products.clear();
            await db.batches.clear();
            await db.stockHistory.clear();
            await db.sales.clear();
            await db.settings.clear();
            await db.settings.put(initialSettings);
          }
        );

        await supabase.from('store_settings').upsert(
          toDbSettings(user.id, initialSettings, {
            termsAcceptedAt:
              (user.user_metadata?.terms_accepted_at as string | undefined) ||
              new Date().toISOString(),
            termsVersion:
              (user.user_metadata?.terms_version as string | undefined) || CURRENT_TERMS_VERSION,
          }),
          { onConflict: 'user_id' }
        );
      }
    }

    localStorage.removeItem(PENDING_SYNC_STORAGE_KEY);
    setSyncState('synced');
  } catch (err) {
    console.warn('Cloud hydrate error (falling back to local cache):', err);
    setSyncState('offline');
  }
}

export const cloudSyncService = {
  syncSettings(settings: ShopSettings) {
    return enqueueSync(async () => {
      const user = await getAuthenticatedUser();
      if (!user) return;
      const { error } = await supabase
        .from('store_settings')
        .upsert(toDbSettings(user.id, settings), { onConflict: 'user_id' });
      if (error) throw error;
    });
  },

  syncProducts(products: Product[]) {
    return enqueueSync(async () => {
      const user = await getAuthenticatedUser();
      if (!user || products.length === 0) return;
      await upsertChunked(
        'products',
        products.map((p) => toDbProduct(user.id, p)),
        'user_id,id'
      );
    });
  },

  syncUpsertBundle(bundle: {
    products?: Product[];
    batches?: ProductBatch[];
    history?: StockHistory[];
    sales?: SaleTransaction[];
  }) {
    return enqueueSync(async () => {
      const user = await getAuthenticatedUser();
      if (!user) return;

      if (bundle.products?.length) {
        await upsertChunked(
          'products',
          bundle.products.map((p) => toDbProduct(user.id, p)),
          'user_id,id'
        );
      }
      if (bundle.batches?.length) {
        await upsertChunked(
          'product_batches',
          bundle.batches.map((b) => toDbBatch(user.id, b)),
          'user_id,id'
        );
      }
      if (bundle.history?.length) {
        await upsertChunked(
          'stock_history',
          bundle.history.map((h) => toDbHistory(user.id, h)),
          'user_id,id'
        );
      }
      if (bundle.sales?.length) {
        await upsertChunked(
          'sales',
          bundle.sales.map((s) => toDbSale(user.id, s)),
          'user_id,id'
        );
      }
    });
  },

  deleteProduct(productId: string) {
    return enqueueSync(async () => {
      const user = await getAuthenticatedUser();
      if (!user) return;
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('user_id', user.id)
        .eq('id', productId);
      if (error) throw error;
    });
  },

  clearStoreData() {
    return enqueueSync(async () => {
      const user = await getAuthenticatedUser();
      if (!user) return;
      await Promise.all([
        supabase.from('product_batches').delete().eq('user_id', user.id),
        supabase.from('products').delete().eq('user_id', user.id),
        supabase.from('stock_history').delete().eq('user_id', user.id),
        supabase.from('sales').delete().eq('user_id', user.id),
      ]);
    });
  },

  pushAllLocalToCloud,
};

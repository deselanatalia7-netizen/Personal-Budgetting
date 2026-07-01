import { localDb } from './localDb';

class MockQueryBuilder {
  private tableName: string;
  private filters: { [key: string]: any } = {};
  private orderFields: { column: string; ascending: boolean }[] = [];
  private action: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private payload: any = null;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  select(_columns?: string) {
    if (this.action !== 'insert' && this.action !== 'update' && this.action !== 'delete') {
      this.action = 'select';
    }
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orderFields.push({
      column,
      ascending: options?.ascending !== false,
    });
    return this;
  }

  eq(column: string, value: any) {
    this.filters[column] = value;
    return this;
  }

  insert(payload: any) {
    this.action = 'insert';
    this.payload = payload;
    return this;
  }

  update(payload: any) {
    this.action = 'update';
    this.payload = payload;
    return this;
  }

  delete() {
    this.action = 'delete';
    return this;
  }

  async execute() {
    try {
      // Simulate network latency for visual fidelity (e.g. loaders and spinners)
      await new Promise(resolve => setTimeout(resolve, 300));

      if (this.tableName === 'categories') {
        if (this.action === 'select') {
          let data = localDb.getCategories();

          // Apply filters
          if (this.filters['user_id']) {
            data = data.filter(c => c.user_id === this.filters['user_id']);
          }

          // Apply orders
          if (this.orderFields.length > 0) {
            data.sort((a: any, b: any) => {
              for (const { column, ascending } of this.orderFields) {
                if (a[column] < b[column]) return ascending ? -1 : 1;
                if (a[column] > b[column]) return ascending ? 1 : -1;
              }
              return 0;
            });
          }
          return { data, error: null };
        } 
        
        if (this.action === 'insert') {
          const payloads = Array.isArray(this.payload) ? this.payload : [this.payload];
          const results = payloads.map(p => localDb.addCategory(p.name, p.type, p.user_id));
          return { data: results, error: null };
        }

        if (this.action === 'delete') {
          const deleteId = this.filters['id'];
          if (deleteId) {
            localDb.deleteCategory(deleteId);
          }
          return { data: null, error: null };
        }
      }

      if (this.tableName === 'transactions') {
        if (this.action === 'select') {
          let transactions = localDb.getTransactions();
          const categories = localDb.getCategories();

          // Perform relation joins (categories sub-selection)
          let joinedData = transactions.map(tx => ({
            ...tx,
            categories: categories.find(c => c.id === tx.category_id) || null
          }));

          // Apply filters
          if (this.filters['id']) {
            joinedData = joinedData.filter(t => t.id === this.filters['id']);
          }
          if (this.filters['user_id']) {
            joinedData = joinedData.filter(t => t.user_id === this.filters['user_id']);
          }

          // Apply orders (newest dates first usually, or ordered by option)
          if (this.orderFields.length > 0) {
            joinedData.sort((a: any, b: any) => {
              for (const { column, ascending } of this.orderFields) {
                const valA = a[column];
                const valB = b[column];
                if (valA < valB) return ascending ? -1 : 1;
                if (valA > valB) return ascending ? 1 : -1;
              }
              return 0;
            });
          } else {
            // Default sort by date descending
            joinedData.sort((a, b) => new Date(b.transaction_date).getTime() - new Date(a.transaction_date).getTime());
          }

          return { data: joinedData, error: null };
        }

        if (this.action === 'insert') {
          const payloads = Array.isArray(this.payload) ? this.payload : [this.payload];
          const results = payloads.map(p => localDb.addTransaction(p));
          return { data: results, error: null };
        }

        if (this.action === 'update') {
          const updateId = this.filters['id'];
          if (updateId) {
            const result = localDb.updateTransaction(updateId, this.payload);
            return { data: result, error: null };
          }
          throw new Error('Update requires an ID filter.');
        }

        if (this.action === 'delete') {
          const deleteId = this.filters['id'];
          if (deleteId) {
            localDb.deleteTransaction(deleteId);
          }
          return { data: null, error: null };
        }
      }

      return { data: null, error: { message: 'Table not mocked: ' + this.tableName } };
    } catch (err: any) {
      console.error('Mock database error:', err);
      // Return error format matches Supabase error
      return { data: null, error: { code: err.code || 'MOCK_ERROR', message: err.message || 'Error occurred.' } };
    }
  }

  then(onfulfilled?: (value: any) => any, onrejected?: (reason: any) => any) {
    return this.execute().then(onfulfilled, onrejected);
  }
}

export const mockSupabase = {
  from(tableName: string) {
    return new MockQueryBuilder(tableName);
  },
  auth: {
    async getSession() {
      return { data: { session: null }, error: null };
    },
    async signOut() {
      return { error: null };
    },
    onAuthStateChange() {
      return { data: { subscription: { unsubscribe() {} } } };
    }
  }
};
export type MockSupabaseClient = typeof mockSupabase;

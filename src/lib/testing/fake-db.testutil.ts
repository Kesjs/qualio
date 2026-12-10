/* eslint-disable @typescript-eslint/no-explicit-any */
/** Mini base en mémoire qui imite la partie de l'API Supabase utilisée par les routes de test (uniquement pour les tests). */
type Row = Record<string, any>
const UNIQUE: Record<string, string[]> = { campaign_applications: ['campaign_id', 'tester_id'], test_reports: ['application_id'], tester_profiles: ['user_id'] }

/** Valeurs par défaut des colonnes (reprises de la migration) pour que les insertions se comportent comme en base. */
const DEFAULTS: Record<string, Row> = {
  campaigns: { status: 'draft', min_grade: 'explorer', visibility: 'public', stage: 'beta' },
  campaign_applications: { status: 'applied' },
  test_reports: { validation_status: 'pending', interest: 'no_contact', contact_consent: false },
  tester_profiles: { grade: 'explorer', reliability_points: 0, validated_reports: 0, flagged_reports: 0, specializations: [], suspended_at: null },
}

export class FakeDb {
  tables: Record<string, Row[]> = {}
  emails: Record<string, string> = {}
  private seq = 0
  auth = { admin: { getUserById: async (id: string) => ({ data: { user: this.emails[id] ? { email: this.emails[id] } : null }, error: null }) } }

  seed(table: string, rows: Row[]) {
    this.tables[table] = [...(this.tables[table] ?? []), ...rows.map((row) => ({ ...row }))]
    return this
  }
  newId() {
    this.seq += 1
    return `00000000-0000-4000-8000-${String(this.seq).padStart(12, '0')}`
  }
  from(table: string) {
    return new Query(this, table)
  }
}

class Query {
  private op: 'select' | 'insert' | 'update' | 'delete' | 'upsert' = 'select'
  private filters: Array<(row: Row) => boolean> = []
  private payload: Row | Row[] | null = null
  private selectStr = '*'
  private head = false
  private wantsCount = false
  private orderKey: string | null = null
  private ascending = true
  private max = Infinity
  private conflict: string | null = null

  constructor(private db: FakeDb, private table: string) {}

  select(columns = '*', options?: { count?: string; head?: boolean }) {
    this.selectStr = columns
    if (options?.head) this.head = true
    if (options?.count) this.wantsCount = true
    return this
  }
  insert(rows: Row | Row[]) { this.op = 'insert'; this.payload = rows; return this }
  update(patch: Row) { this.op = 'update'; this.payload = patch; return this }
  delete() { this.op = 'delete'; return this }
  upsert(row: Row, options?: { onConflict?: string }) { this.op = 'upsert'; this.payload = row; this.conflict = options?.onConflict ?? null; return this }
  eq(key: string, value: unknown) { this.filters.push((row) => row[key] === value); return this }
  neq(key: string, value: unknown) { this.filters.push((row) => row[key] !== value); return this }
  in(key: string, values: unknown[]) { this.filters.push((row) => values.includes(row[key])); return this }
  lte(key: string, value: string) { this.filters.push((row) => String(row[key]) <= value); return this }
  order(key: string, options?: { ascending?: boolean }) { this.orderKey = key; this.ascending = options?.ascending !== false; return this }
  limit(n: number) { this.max = n; return this }
  maybeSingle() { return Promise.resolve(this.run()).then((r) => ({ data: Array.isArray(r.data) ? r.data[0] ?? null : r.data, error: r.error })) }
  single() { return Promise.resolve(this.run()).then((r) => { const first = Array.isArray(r.data) ? r.data[0] : r.data; return first ? { data: first, error: null } : { data: null, error: { code: 'PGRST116', message: 'no rows' } } }) }
  then(resolve: (value: any) => unknown, reject?: (reason: unknown) => unknown) { return Promise.resolve(this.run()).then(resolve, reject) }

  private matching() {
    return (this.db.tables[this.table] ??= []).filter((row) => this.filters.every((f) => f(row)))
  }
  private project(row: Row) {
    const stripped = this.selectStr.replace(/\w+:\w+\([^)]*\)/g, '')
    if (stripped.includes('*')) return { ...row }
    const out: Row = {}
    for (const column of stripped.split(',').map((c) => c.trim()).filter(Boolean)) if (column in row) out[column] = row[column]
    return out
  }
  private expand(row: Row) {
    const out = this.project(row)
    for (const match of this.selectStr.matchAll(/(\w+):(\w+)\(([^)]*)\)/g)) {
      const [, alias, table] = match
      const rows = this.db.tables[table] ?? []
      if (row[`${alias}_id`] !== undefined) out[alias] = rows.find((r) => r.id === row[`${alias}_id`]) ?? null
      else out[alias] = rows.filter((r) => r[`${this.table.replace(/s$/, '').replace(/^test_report$/, 'report')}_id`] === row.id)
    }
    return out
  }
  private run(): { data: any; error: any; count?: number } {
    const rows = (this.db.tables[this.table] ??= [])
    if (this.op === 'insert' || this.op === 'upsert') {
      const list = Array.isArray(this.payload) ? this.payload : [this.payload as Row]
      const created: Row[] = []
      for (const item of list) {
        const keys = UNIQUE[this.table]
        const key = this.op === 'upsert' ? (this.conflict ?? '').split(',').filter(Boolean) : keys
        const existing = key?.length ? rows.find((r) => key.every((k) => r[k] === item[k])) : undefined
        if (existing) {
          if (this.op === 'upsert') { Object.assign(existing, item); created.push(existing); continue }
          return { data: null, error: { code: '23505', message: 'duplicate key' } }
        }
        const row = { id: this.db.newId(), created_at: new Date().toISOString(), ...(DEFAULTS[this.table] ?? {}), ...item }
        rows.push(row)
        created.push(row)
      }
      return { data: created.map((r) => this.expand(r)), error: null }
    }
    if (this.op === 'update') {
      const hit = this.matching()
      for (const row of hit) Object.assign(row, this.payload)
      return { data: hit.map((r) => this.expand(r)), error: null }
    }
    if (this.op === 'delete') {
      const hit = new Set(this.matching())
      this.db.tables[this.table] = rows.filter((r) => !hit.has(r))
      return { data: null, error: null }
    }
    let hit = this.matching()
    if (this.orderKey) {
      const key = this.orderKey
      hit = [...hit].sort((a, b) => (String(a[key]) < String(b[key]) ? -1 : 1) * (this.ascending ? 1 : -1))
    }
    const count = hit.length
    hit = hit.slice(0, this.max)
    return { data: this.head ? null : hit.map((r) => this.expand(r)), error: null, count: this.wantsCount ? count : undefined }
  }
}

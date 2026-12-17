// Scratchpads' worker: reads and writes plain files in one folder. The panel reaches it with one request, "api".
import type { OrcaWorkerApi } from 'orca/worker'
import { createApi, type Req } from './api.ts'

export default function activate(orca: OrcaWorkerApi): void {
  const call = (method: string, params?: Record<string, unknown>) => (orca.host.call as any)(method, params ?? {})
  const api = createApi({
    directory: async () => {
      const s = (await call('settings.get')) as { settings?: { directory?: string } } & { directory?: string }
      return (s.settings ?? s).directory ?? ''
    }
  })
  orca.panels.handle('api', (req) => api(req as unknown as Req) as any)
}

import type { ConnectionConfig, IpcResult } from '@shared/types'

/** Unwrap an IPC result, turning { ok: false } into a thrown Error. */
export async function unwrap<T>(p: Promise<IpcResult<T>>): Promise<T> {
  const r = await p
  if (!r.ok) throw new Error(r.error)
  return r.data
}

export const errMsg = (e: unknown): string => (e instanceof Error ? e.message : String(e))

export function connectionTarget(config: ConnectionConfig | undefined): string {
  const ssh = config?.ssh?.enabled ? config.ssh : undefined
  return JSON.stringify([config?.kind, config?.host, config?.port, config?.user, config?.database, ssh?.host, ssh?.port, ssh?.user])
}

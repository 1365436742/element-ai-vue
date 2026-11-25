import { inject, type InjectionKey } from 'vue'
import type { PptEditorContext } from './useWorkspace.js'
export const pptEditorContextKey: InjectionKey<PptEditorContext> =
  Symbol('PptEditorContext')
/** Use in a descendant of PptEditorProvider or PptEditor. */
export function usePptEditor(): PptEditorContext {
  const context = inject(pptEditorContextKey)
  if (!context)
    throw new Error(
      'PPT components require a PptEditorProvider or PptEditor ancestor'
    )
  return context
}
export type { PptEditorContext } from './useWorkspace.js'

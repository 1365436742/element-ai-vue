import type { PropType } from 'vue'
import type { EditorController } from '../controller.js'
import type { PptSource, PptEditorOptions } from '../types.js'
export const pptEditorProps = {
  source: { type: [String, Object] as PropType<PptSource> },
  editable: { type: Boolean, default: true },
  options: {
    type: Object as PropType<PptEditorOptions>,
    default: () => ({}),
  },
  controller: { type: Object as PropType<EditorController> },
}

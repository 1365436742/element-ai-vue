import { h, defineComponent, Fragment } from 'vue'

import { usePptEditor } from './context.js'
export const PptFileInputs = defineComponent({
  name: 'PptFileInputs',
  setup() {
    const workspace = usePptEditor()
    const {
      fileInput,
      imageInput,
      resourceInput,
      resourceTarget,
      replaceFile,
      importFile,
    } = workspace
    return () =>
      h(Fragment, null, [
        h('input', {
          ref: fileInput,
          type: 'file',
          accept: '.pptx,.ppt',
          hidden: true,
          onChange: (e: Event) => importFile(e),
        }),
        h('input', {
          ref: imageInput,
          type: 'file',
          accept: 'image/png,image/jpeg,image/webp,image/gif',
          hidden: true,
          onChange: (e: Event) => importFile(e, true),
        }),
        h('input', {
          ref: resourceInput,
          type: 'file',
          hidden: true,
          'aria-label': '替换画布资源',
          accept:
            resourceTarget.value?.object.kind === 'media'
              ? resourceTarget.value.object.mediaType === 'audio'
                ? 'audio/mpeg'
                : 'video/mp4'
              : 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml',
          onChange: replaceFile,
        }),
      ])
  },
})

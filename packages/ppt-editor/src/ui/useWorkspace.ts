import {
  h,
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue'
import {
  importPresentation,
  insertImageFromFile,
  replaceObjectResource,
} from '../import.js'
import { EditorController } from '../controller.js'
import type {
  Command,
  PptEditorOptions,
  PptSource,
  SceneObject,
  ScenePage,
  TextStyle,
} from '../types.js'
import { icon } from './icons.js'
import type { CanvasEditor } from './scene.js'
import { CanvasGestures } from './gestures.js'
import { reconcile } from './reconcile.js'
export interface WorkspaceProps {
  source?: PptSource
  editable: boolean
  options: PptEditorOptions
  controller?: EditorController
}
export function useWorkspace(
  props: WorkspaceProps,
  emit: (event: 'ready' | 'change' | 'error', value: unknown) => void
) {
  const editor =
    props.controller ??
    new EditorController({ ...props.options, editable: props.editable })
  const state = shallowRef(editor.getState()),
    pagePart = ref(''),
    selected = ref(''),
    panel = ref(false),
    pagesOpen = ref(false),
    modal = ref<'url' | 'table' | undefined>(),
    tableRows = ref(3),
    tableColumns = ref(3),
    mobile = ref(false),
    textInput = ref<HTMLTextAreaElement>(),
    url = ref(''),
    toast = ref(''),
    zoom = ref(0),
    pan = ref({ x: 0, y: 0 }),
    fit = ref(0.7),
    container = ref<HTMLElement>(),
    fileInput = ref<HTMLInputElement>(),
    imageInput = ref<HTMLInputElement>(),
    editText = ref<string>(),
    editingId = ref(''),
    draftFrame = ref<{
      id: string
      x: number
      y: number
      width: number
      height: number
      rotation?: number
    }>(),
    presenting = ref(false)
  const inlineEdit = shallowRef<{
    object: SceneObject
    kind: 'table' | 'diagram'
    row?: number
    column?: number
    nodeId?: string
    original: string
    revision: number
    style?: TextStyle
  }>()
  const inlineValue = ref(''),
    inlineError = ref(''),
    inlineBusy = ref(false)
  const inlineInput = ref<HTMLTextAreaElement>()
  const resourceInput = ref<HTMLInputElement>()
  const resourceTarget = shallowRef<{
    object: SceneObject
    revision: number
  }>()
  let inlineComposing = false
  let resize: ResizeObserver | undefined,
    toastTimer: ReturnType<typeof setTimeout> | undefined,
    unsubscribe: () => void
  let drag:
    | {
        id: string
        pointer: number
        startX: number
        startY: number
        object: SceneObject
        resize: boolean
        captureTarget: HTMLElement
      }
    | undefined
  const gestures = new CanvasGestures()
  let spaceHeld = false
  let composing = false
  const replacement = ref('')
  let textSession: ReturnType<EditorController['beginTextSession']>
  const textDraft = ref('')
  const scene = computed(() => state.value.scene)
  const pages = computed(() =>
    state.value.workspace === 'master'
      ? [...scene.value.masters, ...scene.value.layouts]
      : scene.value.slides
  )
  const page = computed(
    () => pages.value.find((p) => p.part === pagePart.value) ?? pages.value[0]
  )
  const object = computed(() =>
    [...(page.value?.objects ?? []), ...(page.value?.groups ?? [])].find(
      (o) => o.id === selected.value && !o.inherited
    )
  )
  const scale = computed(() => zoom.value || fit.value)
  const writable = computed(() => state.value.editable && !presenting.value)
  const notify = (message: string) => {
    toast.value = message
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => (toast.value = ''), 4000)
  }
  const fail = (error: unknown) => {
    const message = error instanceof Error ? error.message : String(error)
    notify(message)
    emit('error', error)
  }
  const run = async (command: Command) => {
    if (!writable.value || (inlineEdit.value && !(await commitInline()))) return
    try {
      return await editor.execute(command)
    } catch (error) {
      fail(error)
    }
  }
  const choose = async (target: ScenePage) => {
    if (inlineEdit.value && !(await commitInline())) return
    if (editingId.value) await commitText()
    pagePart.value = target.part
    selected.value = ''
    pagesOpen.value = false
  }
  async function commitInline(): Promise<boolean> {
    const edit = inlineEdit.value
    if (!edit) return true
    if (inlineBusy.value || inlineComposing) return false
    if (inlineValue.value === edit.original) {
      inlineEdit.value = undefined
      return true
    }
    if (!writable.value) {
      inlineError.value = '当前不可编辑，草稿已保留'
      return false
    }
    inlineBusy.value = true
    try {
      if (state.value.revision !== edit.revision)
        throw Error('文档已变化，草稿已保留。请复制文字后取消，再重新编辑。')
      if (edit.kind === 'table')
        await setCell(
          edit.object,
          edit.row!,
          edit.column!,
          inlineValue.value,
          edit.original,
          edit.revision
        )
      else
        await editor.execute({
          type: 'diagram.text.set',
          ref: edit.object,
          nodeId: edit.nodeId!,
          text: inlineValue.value,
        })
      inlineEdit.value = undefined
      inlineError.value = ''
      return true
    } catch (error) {
      inlineError.value = error instanceof Error ? error.message : String(error)
      return false
    } finally {
      inlineBusy.value = false
    }
  }
  async function editCanvas(event: MouseEvent, target: SceneObject) {
    if (!writable.value || target.inherited) return
    const hit = event.target as Element
    const cell = hit.closest('[data-ppt-row]') as HTMLElement | null
    const node = hit.closest('[data-ppt-diagram-node]') as HTMLElement | null
    if (!(await commitInline())) return
    await commitText()
    const current = page.value?.objects.find(
      (o) => o.id === target.id && o.part === target.part && !o.inherited
    )
    if (!current || !writable.value) return
    target = current
    if (target.kind === 'image') {
      replaceResource(target)
      return
    }
    if (target.kind === 'table' && cell) {
      const row = Number(cell.dataset.pptRow),
        column = Number(cell.dataset.pptColumn)
      inlineEdit.value = {
        object: target,
        kind: 'table',
        row,
        column,
        original: target.cells?.[row]?.[column] ?? '',
        revision: state.value.revision,
        style: target.tableCells?.[row]?.[column]?.style,
      }
    } else if (target.kind === 'diagram' && node) {
      const id = node.dataset.pptDiagramNode,
        source = target.diagramTexts?.find((text) => text.id === id)
      if (!source) return
      inlineEdit.value = {
        object: target,
        kind: 'diagram',
        nodeId: id,
        original: source.text,
        revision: state.value.revision,
        style: target.children?.find((child) => child.diagramNodeId === id)
          ?.richText?.paragraphs[0]?.runs[0]?.style,
      }
    } else {
      edit(target)
      return
    }
    selected.value = target.id
    panel.value = false
    inlineValue.value = inlineEdit.value.original
    inlineError.value = ''
    await nextTick()
    inlineInput.value?.focus()
  }
  function replaceResource(target: SceneObject) {
    if (!writable.value) return
    resourceTarget.value = { object: target, revision: state.value.revision }
    void nextTick(() => resourceInput.value?.click())
  }
  async function replaceFile(event: Event) {
    const input = event.target as HTMLInputElement,
      file = input.files?.[0],
      snapshot = resourceTarget.value
    try {
      if (!file || !snapshot || !writable.value) return
      if (state.value.revision !== snapshot.revision)
        throw Error('文档已变化，请重新选择要替换的资源')
      await replaceAsset(snapshot.object, file)
    } catch (error) {
      fail(error)
    } finally {
      input.value = ''
      resourceTarget.value = undefined
    }
  }
  function textEditor() {
    return h('textarea', {
      ref: textInput,
      class: 'ppt-text-editor',
      readOnly: !writable.value,
      value: editText.value,
      onInput: (event: Event) =>
        (editText.value = (event.target as HTMLTextAreaElement).value),
      onBlur: commitText,
      onCompositionstart: () => (composing = true),
      onCompositionend: () => (composing = false),
      onPointerdown: (e: PointerEvent) => e.stopPropagation(),
      onDblclick: (e: Event) => e.stopPropagation(),
      onKeydown: (e: KeyboardEvent) => {
        e.stopPropagation()
        if (e.isComposing || composing) return
        if (e.key === 'Escape') {
          editingId.value = ''
          textSession = undefined
        } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault()
          void commitText()
        }
      },
      'aria-label': '编辑文字',
    })
  }
  function canvasEditor(target: SceneObject): CanvasEditor | undefined {
    const edit = inlineEdit.value
    if (
      !edit ||
      edit.object.id !== target.id ||
      edit.object.part !== target.part
    )
      return undefined
    return {
      kind: edit.kind,
      row: edit.row,
      column: edit.column,
      nodeId: edit.nodeId,
      content: h('textarea', {
        ref: inlineInput,
        class: 'ppt-inline-cell-editor',
        value: inlineValue.value,
        'aria-label':
          edit.kind === 'table'
            ? `编辑单元格 ${edit.row! + 1} · ${edit.column! + 1}`
            : '编辑 SmartArt 节点',
        readOnly: !writable.value || inlineBusy.value,
        onInput: (e: Event) => {
          inlineValue.value = (e.target as HTMLTextAreaElement).value
        },
        onBlur: () => void commitInline(),
        onPointerdown: (e: Event) => e.stopPropagation(),
        onDblclick: (e: Event) => e.stopPropagation(),
        onCompositionstart: () => {
          inlineComposing = true
        },
        onCompositionend: () => {
          inlineComposing = false
        },
        onKeydown: (e: KeyboardEvent) => {
          e.stopPropagation()
          if (e.isComposing || inlineComposing) return
          if (e.key === 'Escape' && !inlineBusy.value) {
            e.preventDefault()
            inlineEdit.value = undefined
            inlineError.value = ''
          } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault()
            void commitInline()
          }
        },
      }),
    }
  }
  async function enterPresentation() {
    if (!(await commitInline()) || composing) return
    await commitText()
    pointerCancel()
    gestures.reset()
    spaceHeld = false
    selected.value = ''
    panel.value = false
    if (state.value.workspace === 'master') editor.setWorkspace('slides')
    presenting.value = true
    fitCanvas()
    await nextTick()
    container.value?.focus()
  }
  function stepPresentation(direction: number) {
    const index = pages.value.findIndex((p) => p.part === page.value?.part)
    const next = Math.max(
      0,
      Math.min(pages.value.length - 1, index + direction)
    )
    if (next !== index) void choose(pages.value[next]!)
  }
  const update = (
    patch: Extract<Command, { type: 'object.update' }>['patch']
  ) =>
    object.value &&
    run({
      type: 'object.update',
      ref: { part: object.value.part, id: object.value.id },
      patch,
    })
  const style = (patch: TextStyle) => update({ style: patch })
  async function commitText() {
    if (!editingId.value || composing) return
    const target = page.value?.objects.find(
      (o) => o.id === editingId.value && !o.inherited
    )
    const value = editText.value
    editingId.value = ''
    if (target && value !== undefined && value !== target.text) {
      try {
        await editor.commitTextSession(
          textSession,
          { part: target.part, id: target.id },
          value
        )
        textDraft.value = ''
      } catch (error) {
        textDraft.value = value
        fail(error)
      }
    }
    if (!target && value) textDraft.value = value
    textSession = undefined
  }
  function edit(object: SceneObject) {
    if (
      !writable.value ||
      object.inherited ||
      !['text', 'shape'].includes(object.kind)
    )
      return
    selected.value = object.id
    panel.value = false
    textSession = editor.beginTextSession(object)
    editingId.value = object.id
    editText.value = object.text ?? ''
    void nextTick(() => textInput.value?.focus())
  }
  function canvasPointerDown(event: PointerEvent) {
    if (presenting.value) return
    const control = (event.target as HTMLElement).closest(
      'button,input,textarea,select,video,audio'
    )
    if (control && !control.classList.contains('ppt-resize-handle')) return
    const touch = event.pointerType === 'touch'
    const mousePan = event.button === 1 || (event.button === 0 && spaceHeld)
    if (!touch && !mousePan) return
    const node = event.currentTarget as HTMLElement
    const rect = node.getBoundingClientRect()
    const background = !(event.target as HTMLElement).closest('.ppt-object')
    if (
      gestures.begin(
        event.pointerId,
        { x: event.clientX, y: event.clientY },
        mousePan || background,
        {
          scale: scale.value,
          ...pan.value,
          center: {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          },
        }
      )
    ) {
      pointerCancel()
      if (background) {
        selected.value = ''
        void commitText()
      }
      event.preventDefault()
      event.stopPropagation()
      for (const id of gestures.pointerIds) node.setPointerCapture(id)
    }
  }
  function canvasPointerMove(event: PointerEvent) {
    const view = gestures.move(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    })
    if (gestures.active) {
      event.preventDefault()
      event.stopPropagation()
    }
    if (view) {
      zoom.value = view.scale
      pan.value = { x: view.x, y: view.y }
    }
  }
  function canvasPointerEnd(event: PointerEvent) {
    const active = gestures.active
    gestures.end(event.pointerId)
    if (active) {
      event.preventDefault()
      event.stopPropagation()
      pointerCancel()
    }
  }
  function fitCanvas() {
    zoom.value = 0
    pan.value = { x: 0, y: 0 }
    gestures.reset()
  }
  function pointerDown(
    event: PointerEvent,
    target: SceneObject,
    resizing = false
  ) {
    if (
      event.button !== 0 ||
      target.inherited ||
      !writable.value ||
      editingId.value === target.id
    )
      return
    if (inlineEdit.value) {
      void commitInline()
      return
    }
    event.preventDefault()
    event.stopPropagation()
    void commitText()
    // A normal click manipulates the outer OOXML group. After double-clicking
    // into a member, keep that member selected until the user clicks elsewhere.
    if (
      target.groupIds?.length &&
      selected.value !== target.id &&
      !event.altKey
    )
      target =
        page.value?.groups?.find((group) => group.id === target.groupIds![0]) ??
        target
    selected.value = target.id
    const node = event.currentTarget as HTMLElement
    // Capture only once movement starts; capturing a click retargets the
    // browser's dblclick from its table cell / diagram node to the wrapper.
    drag = {
      id: target.id,
      pointer: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      object: { ...target },
      resize: resizing,
      captureTarget: node,
    }
  }
  function pointerMove(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointer) return
    if (event.buttons === 0) {
      pointerCancel()
      return
    }
    if (event.clientX === drag.startX && event.clientY === drag.startY) return
    drag.captureTarget.setPointerCapture(event.pointerId)
    const dx = (event.clientX - drag.startX) / scale.value,
      dy = (event.clientY - drag.startY) / scale.value,
      o = drag.object
    draftFrame.value = {
      id: o.id,
      x: drag.resize ? o.x : o.x + dx,
      y: drag.resize ? o.y : o.y + dy,
      width: drag.resize ? Math.max(16, o.width + dx) : o.width,
      height: drag.resize ? Math.max(16, o.height + dy) : o.height,
    }
  }
  function pointerUp(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.pointer) return
    const frame = draftFrame.value,
      original = drag.object,
      resizing = drag.resize
    drag = undefined
    draftFrame.value = undefined
    if (frame && writable.value)
      void run({
        type: 'object.update',
        ref: { part: original.part, id: original.id },
        patch: {
          x: Math.round(frame.x),
          y: Math.round(frame.y),
          ...(resizing ? { width: frame.width, height: frame.height } : {}),
        },
      })
  }
  function pointerCancel() {
    drag = undefined
    draftFrame.value = undefined
  }
  async function addTable() {
    if (!page.value) return
    await commitText()
    const result = await run({
      type: 'table.add',
      part: page.value.part,
      cells: Array.from({ length: tableRows.value }, () =>
        Array.from({ length: tableColumns.value }, () => '')
      ),
      frame: {
        x: scene.value.width * 0.15,
        y: scene.value.height * 0.2,
        width: scene.value.width * 0.7,
        height: Math.min(scene.value.height * 0.6, tableRows.value * 60),
      },
    })
    if (result?.ref) {
      selected.value = result.ref.id
      panel.value = true
      modal.value = undefined
    }
  }
  async function setCell(
    target: SceneObject,
    row: number,
    column: number,
    value: string,
    original: string,
    revision?: number
  ) {
    if (revision !== undefined && editor.getState().revision !== revision)
      throw new Error('文档版本已改变，文字草稿已保留；请复制后还原并重新编辑')
    const current = editor.getState().scene
    const table = [...current.slides, ...current.layouts, ...current.masters]
      .find((p) => p.part === target.part)
      ?.objects.find((o) => o.id === target.id && !o.inherited)
    if (!table?.cells?.[row] || table.cells[row][column] === undefined)
      throw new Error('表格已被删除或结构已改变，文字草稿已保留')
    if (
      table.cells[row][column] !== original &&
      table.cells[row][column] !== value
    )
      throw new Error(
        '此单元格已被其他成员修改，文字草稿已保留；可复制后还原并重新编辑'
      )
    const cells = table.cells.map((cells) => [...cells])
    cells[row]![column] = value
    await editor.execute({ type: 'table.set', ref: target, cells })
  }
  async function add(kind: 'text' | 'shape', geometry = 'rect') {
    if (!page.value) return
    await commitText()
    const result = await run({
      type: 'object.add',
      part: page.value.part,
      object: {
        kind,
        frame: {
          x: scene.value.width * 0.2,
          y: scene.value.height * 0.3,
          width: kind === 'text' ? 480 : 240,
          height: kind === 'text' ? 96 : 180,
        },
        text: kind === 'text' ? '在这里输入文字' : undefined,
        style: { fontSize: 36, color: '#203038' },
        fill: kind === 'shape' ? '#e78348' : undefined,
        geometry,
      },
    })
    if (result?.ref) selected.value = result.ref.id
  }
  async function copyPage() {
    if (!page.value) return
    const type =
      state.value.workspace === 'slides'
        ? 'slide.duplicate'
        : scene.value.masters.some((m) => m.part === page.value!.part)
          ? 'master.duplicate'
          : 'layout.duplicate'
    const result = await run({ type, part: page.value.part })
    if (result?.part) pagePart.value = result.part
  }
  async function deletePage() {
    if (!page.value) return
    const type =
      state.value.workspace === 'slides'
        ? 'slide.delete'
        : scene.value.masters.some((m) => m.part === page.value!.part)
          ? 'master.delete'
          : 'layout.delete'
    await run(
      type === 'slide.delete'
        ? { type, part: page.value.part }
        : {
            type,
            part: page.value.part,
            replacementPart: replacement.value || undefined,
          }
    )
  }
  async function placeholder() {
    if (!page.value) return
    const index =
      Math.max(
        -1,
        ...page.value.objects.map((o) =>
          Number(o.placeholder?.split(':')[1] ?? -1)
        )
      ) + 1
    const result = await run({
      type: 'object.add',
      part: page.value.part,
      object: {
        kind: 'text',
        text: '单击编辑占位符',
        frame: { x: 80, y: 100, width: 600, height: 120 },
        style: { fontSize: 40 },
      },
    })
    if (result?.ref) {
      selected.value = result.ref.id
      await run({
        type: 'placeholder.set',
        ref: result.ref,
        placeholderType: 'body',
        index,
      })
    }
  }
  async function open(source: PptSource) {
    if (!(await commitInline())) throw new Error('请先处理未提交的单元格草稿')
    await commitText()
    await importPresentation(editor, source)
    pagePart.value = ''
    selected.value = ''
  }
  async function insertImage(
    file: File | Blob,
    options?: Parameters<typeof insertImageFromFile>[3]
  ) {
    if (!writable.value || !page.value) throw new Error('当前不可编辑')
    if (!(await commitInline())) throw new Error('请先处理未提交的单元格草稿')
    await commitText()
    const result = await insertImageFromFile(
      editor,
      page.value.part,
      file,
      options
    )
    if (result.ref) selected.value = result.ref.id
    return result
  }
  async function replaceAsset(target: SceneObject, file: File | Blob) {
    if (!writable.value) throw new Error('当前不可编辑')
    if (!(await commitInline())) throw new Error('请先处理未提交的单元格草稿')
    await commitText()
    return replaceObjectResource(editor, target, file)
  }
  async function importFile(event: Event, isImage = false) {
    const input = event.target as HTMLInputElement,
      file = input.files?.[0]
    if (!file) return
    try {
      if (isImage) await insertImage(file)
      else {
        await open(file)
        notify('演示文稿已打开')
      }
    } catch (error) {
      fail(error)
    } finally {
      input.value = ''
    }
  }
  async function download() {
    try {
      if (!(await commitInline())) return
      await commitText()
      const blob = await editor.exportFile(),
        link = document.createElement('a'),
        href = URL.createObjectURL(blob)
      link.href = href
      link.download = `${scene.value.title || '演示文稿'}.pptx`
      link.click()
      setTimeout(() => URL.revokeObjectURL(href), 30000)
      notify('已导出标准 PPTX 文件')
    } catch (error) {
      fail(error)
    }
  }
  function keydown(event: KeyboardEvent) {
    if (presenting.value) {
      if (event.key === 'Escape') {
        event.preventDefault()
        presenting.value = false
        return
      }
      if (
        (event.target as Element).closest(
          'input,textarea,select,video,audio,button,a,[role=button],[contenteditable=true]'
        )
      )
        return
      if (
        [
          'ArrowRight',
          'ArrowDown',
          'PageDown',
          ' ',
          'ArrowLeft',
          'ArrowUp',
          'PageUp',
          'Home',
          'End',
        ].includes(event.key)
      ) {
        event.preventDefault()
        if (event.key === 'Home') void choose(pages.value[0]!)
        else if (event.key === 'End') void choose(pages.value.at(-1)!)
        else
          stepPresentation(
            ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key) ? -1 : 1
          )
      }
      return
    }
    if (
      (event.target as HTMLElement).closest(
        'input,textarea,select,button,[contenteditable=true],[role=button]'
      )
    )
      return
    if (event.code === 'Space') {
      spaceHeld = true
      event.preventDefault()
      return
    }
    const mod = event.ctrlKey || event.metaKey
    if (mod && event.key.toLowerCase() === 's') {
      event.preventDefault()
      void download()
      return
    }
    if (!writable.value) return
    if (mod && event.key.toLowerCase() === 'z') {
      event.preventDefault()
      void (event.shiftKey ? editor.redo() : editor.undo()).catch(fail)
    }
    if (event.key === 'Escape') {
      selected.value = ''
      presenting.value = false
      panel.value = false
    }
    if (object.value && (event.key === 'Delete' || event.key === 'Backspace')) {
      event.preventDefault()
      void run({ type: 'object.delete', ref: object.value })
      selected.value = ''
    }
    if (object.value && event.key.startsWith('Arrow')) {
      event.preventDefault()
      const step = event.shiftKey ? 10 : 1
      void update({
        x:
          object.value.x +
          (event.key === 'ArrowRight'
            ? step
            : event.key === 'ArrowLeft'
              ? -step
              : 0),
        y:
          object.value.y +
          (event.key === 'ArrowDown'
            ? step
            : event.key === 'ArrowUp'
              ? -step
              : 0),
      })
    }
  }
  const btn = (
    label: string,
    glyph: string,
    action: () => unknown,
    disabled = false,
    extra = ''
  ) =>
    h(
      'button',
      {
        type: 'button',
        class: ['ppt-button', extra],
        title: label,
        'aria-label': label,
        disabled,
        onClick: action,
      },
      [icon(glyph), h('span', label)]
    )
  const tool = (
    label: string,
    glyph: string,
    action: () => unknown,
    disabled = false
  ) => btn(label, glyph, action, disabled, 'ppt-tool')
  function field(
    label: string,
    value: number,
    action: (n: number) => void,
    min?: number,
    max?: number
  ) {
    return h('label', { class: 'ppt-field' }, [
      h('span', label),
      h('input', {
        type: 'number',
        value: Math.round(value * 10) / 10,
        min,
        max,
        disabled: !writable.value,
        onChange: (e: Event) => {
          const n = Number((e.target as HTMLInputElement).value)
          if (
            Number.isFinite(n) &&
            (min === undefined || n >= min) &&
            (max === undefined || n <= max)
          )
            action(n)
        },
      }),
    ])
  }
  function colorField(
    label: string,
    value: string,
    action: (color: string) => void
  ) {
    return h('label', { class: 'ppt-color-field' }, [
      h('span', label),
      h('span', { class: 'ppt-color-value' }, [
        h('input', {
          type: 'color',
          value: /^#[\da-f]{6}$/i.test(value) ? value : '#ffffff',
          disabled: !writable.value,
          onInput: (event: Event) =>
            action((event.target as HTMLInputElement).value),
        }),
        value.toUpperCase(),
      ]),
    ])
  }

  const updateMobile = () => {
    mobile.value = window.matchMedia('(max-width: 760px)').matches
  }
  onMounted(() => {
    updateMobile()
    window.addEventListener('resize', updateMobile)
    window.addEventListener('pointermove', pointerMove)
    window.addEventListener('pointerup', pointerUp)
    window.addEventListener('pointercancel', pointerCancel)
    window.addEventListener('blur', pointerCancel)
    unsubscribe = editor.subscribe((value) => {
      state.value = {
        ...value,
        scene: reconcile(state.value.scene, value.scene),
      }
      if (value.generation && value.scene.slides.length)
        pagePart.value = value.scene.slides.at(-1)!.part
      emit('change', value)
      if (!value.editable) {
        pointerCancel()
        if (editingId.value) {
          textDraft.value = editText.value ?? ''
          editingId.value = ''
        }
      }
    })
    resize = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (rect)
        fit.value = Math.max(
          0.1,
          Math.min(
            (rect.width - (mobile.value ? 24 : 80)) / scene.value.width,
            (rect.height - 100) / scene.value.height,
            1.25
          )
        )
    })
    if (container.value) resize.observe(container.value)
    const source = props.source ?? props.options.source
    if (source)
      void open(source)
        .then(() => emit('ready', editor))
        .catch(fail)
    else emit('ready', editor)
  })
  watch(container, (element, previous) => {
    if (previous) resize?.unobserve?.(previous)
    if (element) resize?.observe(element)
  })
  watch(
    () => page.value?.part,
    () => {
      pan.value = { x: 0, y: 0 }
      gestures.reset()
    }
  )
  watch(
    () => props.source,
    (source) => {
      if (source) void open(source).catch(fail)
    }
  )
  watch(
    () => props.editable,
    (value) => editor.setEditable(value)
  )
  onBeforeUnmount(() => {
    window.removeEventListener('resize', updateMobile)
    window.removeEventListener('pointermove', pointerMove)
    window.removeEventListener('pointerup', pointerUp)
    window.removeEventListener('pointercancel', pointerCancel)
    window.removeEventListener('blur', pointerCancel)
    unsubscribe?.()
    resize?.disconnect()
    clearTimeout(toastTimer)
    if (!props.controller) editor.destroy()
  })

  const api = {
    subscribe: editor.subscribe.bind(editor),
    destroy: editor.destroy.bind(editor),
    open,
    getState: editor.getState.bind(editor),
    execute: editor.execute.bind(editor),
    download,
    exportFile: editor.exportFile.bind(editor),
    exportDocument: editor.exportFile.bind(editor),
    applyGenerationEvent: editor.applyGenerationEvent.bind(editor),
    undo: editor.undo.bind(editor),
    redo: editor.redo.bind(editor),
    resolveDraft: editor.resolveDraft.bind(editor),
    cancelGeneration: editor.cancelGeneration.bind(editor),
    setWorkspace: editor.setWorkspace.bind(editor),
    controller: editor,
  }
  const rootProps = () => ({
    class: [
      'ppt-editor',
      {
        'is-presenting': presenting.value,
        'is-generating': !!state.value.generation,
      },
    ],
    'data-theme': props.options.theme ?? 'light',
    tabindex: 0,
    onKeydown: keydown,
    onKeyup: (event: KeyboardEvent) => {
      if (event.code === 'Space') spaceHeld = false
    },
    onFocusout: (event: FocusEvent) => {
      if (
        !(event.currentTarget as HTMLElement).contains(
          event.relatedTarget as Node | null
        )
      ) {
        spaceHeld = false
        gestures.reset()
      }
    },
  })
  return {
    editor,
    state,
    pagePart,
    selected,
    panel,
    pagesOpen,
    modal,
    tableRows,
    tableColumns,
    mobile,
    textInput,
    url,
    toast,
    zoom,
    pan,
    fit,
    container,
    fileInput,
    imageInput,
    editText,
    editingId,
    draftFrame,
    presenting,
    inlineEdit,
    inlineValue,
    inlineError,
    inlineBusy,
    inlineInput,
    resourceInput,
    resourceTarget,
    gestures,
    replacement,
    textDraft,
    scene,
    pages,
    page,
    object,
    scale,
    writable,
    notify,
    fail,
    run,
    choose,
    commitInline,
    editCanvas,
    replaceResource,
    replaceFile,
    textEditor,
    canvasEditor,
    enterPresentation,
    stepPresentation,
    update,
    style,
    commitText,
    edit,
    canvasPointerDown,
    canvasPointerMove,
    canvasPointerEnd,
    fitCanvas,
    pointerDown,
    pointerMove,
    pointerUp,
    pointerCancel,
    addTable,
    setCell,
    add,
    copyPage,
    deletePage,
    placeholder,
    open,
    insertImage,
    replaceAsset,
    importFile,
    download,
    keydown,
    btn,
    tool,
    field,
    colorField,
    updateMobile,
    api,
    rootProps,
    props,
  }
}
export type PptEditorContext = ReturnType<typeof useWorkspace>

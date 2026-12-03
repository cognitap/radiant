import type { BrowserCommandContext } from 'vitest/node'
import type {} from '@vitest/browser-playwright'

type CDPSession = Awaited<
  ReturnType<ReturnType<BrowserCommandContext['page']['context']>['newCDPSession']>
>
type StackFrame = { functionName: string; url: string; lineNumber: number }
type TraceEvent = {
  name: string
  ph: string
  dur?: number
  args?: { beginData?: { frame?: string; stackTrace?: StackFrame[] } }
}
export type ForcedLayout = { name: string; ms: number; stack: string[] }

const traces = new Map<string, { cdp: CDPSession; events: TraceEvent[] }>()

/** Records the browser's style and layout work until `stopLayoutTrace`. */
export async function startLayoutTrace(context: BrowserCommandContext) {
  const cdp = await context.page.context().newCDPSession(context.page)
  const events: TraceEvent[] = []
  cdp.on('Tracing.dataCollected', ({ value }) => events.push(...(value as unknown as TraceEvent[])))
  await cdp.send('Tracing.start', {
    categories:
      'devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.stack',
    transferMode: 'ReportEvents'
  })
  traces.set(context.sessionId, { cdp, events })
}

/** Style and layout that script forced in the test's frame: the ones that carry a script stack. */
export async function stopLayoutTrace(context: BrowserCommandContext): Promise<ForcedLayout[]> {
  const trace = traces.get(context.sessionId)
  if (!trace) throw new Error('startLayoutTrace must run first')
  traces.delete(context.sessionId)
  const { cdp, events } = trace
  try {
    const complete = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve))
    await cdp.send('Tracing.end')
    await complete
    const url = (await context.frame()).url()
    const frames = [(await cdp.send('Page.getFrameTree')).frameTree]
    let id: string | undefined
    for (const node of frames) {
      if (node.frame.url === url) id = node.frame.id
      frames.push(...(node.childFrames ?? []))
    }
    return events.flatMap(({ name, ph, dur = 0, args }) => {
      const stack = args?.beginData?.stackTrace
      if (ph !== 'X' || (name !== 'UpdateLayoutTree' && name !== 'Layout')) return []
      if (!stack || args?.beginData?.frame !== id) return []
      return {
        name,
        ms: dur / 1000,
        stack: stack.map(
          frame =>
            `${frame.functionName || '(anonymous)'} ${URL.canParse(frame.url) ? new URL(frame.url).pathname : frame.url}:${frame.lineNumber}`
        )
      }
    })
  } finally {
    await cdp.detach()
  }
}

declare module 'vitest/browser' {
  interface BrowserCommands {
    startLayoutTrace(): Promise<void>
    stopLayoutTrace(): Promise<ForcedLayout[]>
  }
}

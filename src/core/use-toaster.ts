import { useEffect, $, $$, ObservableMaybe, Observable, ObservableReadonly } from 'woby'
import { useStore } from './store'
import { toast } from './toast'
import { DefaultToastOptions, Toast, ToastPosition } from './types'

export const useToaster = (toastOptions?: DefaultToastOptions) => {
    const { toasts, pausedAt, startPause: StartPause, endPause: EndPause, onAdded, onRemoved } = useStore(toastOptions)
    const tick = $<number>(0)

    const startPause = () => StartPause(Date.now())
    const updateHeight = (toast: Toast, height: number) => toast.height(height)

    // Set up tick increment on toast add/remove to trigger component re-renders,
    // which keeps the auto-dismiss useEffect running for new toasts
    useEffect(() => {
        const inc = () => tick(tick() + 1)
        onAdded.push(inc)
        onRemoved.push(inc)
        return () => {
            const i = onAdded.indexOf(inc)
            if (i >= 0) onAdded.splice(i, 1)
            const j = onRemoved.indexOf(inc)
            if (j >= 0) onRemoved.splice(j, 1)
        }
    })

    useEffect(() => {
        if ($$(pausedAt)) {
            return void 0
        }

        const now = Date.now()
        const timeouts = toasts().map((t) => {
            if ($$(t.duration) === Infinity) {
                return void 0
            }

            const duration = $$(t.duration)
            const pauseDuration = $$(t.pauseDuration)
            const createdAt = $$(t.createdAt)
            const durationLeft = (duration || 0) + pauseDuration - (now - createdAt)

            if (durationLeft < 0) {
                if ($$(t.visible)) {
                    toast.dismiss(t.id)
                }
                return void 0
            }
            return setTimeout(() => toast.dismiss(t.id), durationLeft)
        })

        return () => {
            timeouts.forEach((timeout) => timeout && clearTimeout(timeout))
        }
    })

    const endPause = () => {
        if ($$(pausedAt))
            EndPause(Date.now())
    }

    const calculateOffset = (toast: Toast, opts?: { reverseOrder?: ObservableMaybe<boolean>, gutter?: number, defaultPosition?: ToastPosition, }) => {
        const { reverseOrder = false, gutter = 8, defaultPosition } = opts || {}

        const relevantToasts = toasts().filter((t) =>
            (t.position || defaultPosition) ===
            (toast.position || defaultPosition) && t.height
        )
        const toastIndex = relevantToasts.findIndex((t) => t.id === toast.id)
        const toastsBefore = relevantToasts.filter((toast, i) => i < toastIndex).length

        const offset = relevantToasts
            .filter((t) => $$(t.visible))
            .slice(...($$(reverseOrder) ? [toastsBefore + 1] : [0, toastsBefore]))
            .reduce((acc, t) => {
                const h = $$(t.height) || 0
                return acc + h + gutter
            }, 0)

        return offset
    }

    return {
        toasts,
        tick,
        handlers: {
            updateHeight,
            startPause,
            endPause,
            calculateOffset,
            onAdded,
            onRemoved
        },
    }
}

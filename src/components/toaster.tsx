/** @jsxImportSource woby */
import { $, $$, useEffect, CSSProperties, Observable, Child, ObservableMaybe, defaults, customElement, ElementAttributes, type JSX } from 'woby'

import {
    resolveValue,
    Toast,
    ToasterProps,
    ToastPosition,
    ToastWrapperProps,
} from '../core/types'
import { useToaster } from '../core/use-toaster'
import { prefersReducedMotion } from '../core/utils'
import { ToastBar } from './toast-bar'
import { append } from '@woby/styled'

const ToastWrapper = ({ toast, className, style, onHeightUpdate, children, }: ToastWrapperProps) => {
    const ref = $<HTMLDivElement>()

    useEffect(() => {
        if (!$$(ref)) return void 0

        const updateHeight = () => {
            const height = $$(ref).getBoundingClientRect().height
            onHeightUpdate(toast, height)
        }
        updateHeight()
        const o = new MutationObserver(updateHeight)
        o.observe($$(ref).parentElement, {
            subtree: true,
            childList: true,
            characterData: true,
        })

        return () => o.disconnect()
    })
    return <div ref={ref} class={className} style={style}>
        {children}
    </div>
}

const getPositionStyle = (position: ObservableMaybe<ToastPosition>, offset: number): CSSProperties => {
    const top = $$(position).includes('top')
    const verticalStyle: CSSProperties = top ? { top: 0 } : { bottom: 0 }
    const horizontalStyle: CSSProperties = $$(position).includes('center') ? { justifyContent: 'center', }
        : $$(position).includes('right') ? { justifyContent: 'flex-end', } : {}

    return {
        left: 0,
        right: 0,
        display: 'flex',
        position: 'absolute',
        transition: prefersReducedMotion()
            ? undefined
            : `all 230ms cubic-bezier(.21,1.02,.73,1)`,
        transform: `translateY(${offset * (top ? 1 : -1)}px)`,
        ...verticalStyle,
        ...horizontalStyle,
    }
}

const activeClass = `
  z-index: 9999;
  > * {
    pointer-events: auto;
  }
`

const DEFAULT_OFFSET = 16

export const Toaster = ({ reverseOrder, position = $('top-center'), toastOptions, gutter, children, containerStyle, containerClassName }: ToasterProps) => {
    const { toasts, tick, handlers } = useToaster(toastOptions)
    const { calculateOffset, updateHeight } = handlers
    const cont = $<HTMLDivElement>()

    // Read tick to trigger component re-renders on toast add/remove,
    // which keeps the auto-dismiss useEffect running
    tick()

    return <div ref={cont}
        style={{
            position: 'fixed',
            zIndex: 9999,
            top: DEFAULT_OFFSET,
            left: DEFAULT_OFFSET,
            right: DEFAULT_OFFSET,
            bottom: DEFAULT_OFFSET,
            pointerEvents: 'none',
            ...containerStyle,
        }}
        class={containerClassName}
        onPointerEnter={handlers.startPause}
        onPointerLeave={handlers.endPause}
    >
        {() => {
            const currentToasts = toasts()
            return currentToasts.map((t) => {
                const toastPosition = t.position || position
                const offset = handlers.calculateOffset(t, {
                    reverseOrder: $$(reverseOrder),
                    gutter: $$(gutter),
                    defaultPosition: $$(position),
                })
                const positionStyle = getPositionStyle($$(toastPosition), offset)
                return <ToastWrapper
                    toast={t}
                    onHeightUpdate={handlers.updateHeight}
                    className={() => $$(t.visible) ? activeClass : ''}
                    style={positionStyle}
                >
                    {/* @ts-ignore */}
                    {t.type === 'custom' ? resolveValue($$(t.message), t) : children ? children(t) : <ToastBar toast={t} position={toastPosition} />}
                </ToastWrapper>
            })
        }}
    </div>
}

// ── CustomElement wrapper ──

const ToasterDefaults = () => ({
    position: $('top-center') as Observable<ToastPosition>,
    reverseOrder: $(false),
    gutter: $(8),
    containerClassName: $(''),
})

const ToasterCustomElement = defaults(ToasterDefaults, (props: Omit<ToasterProps, 'children'>) => {
    const { position, reverseOrder, gutter, containerClassName, toastOptions, containerStyle } = props
    return (
        <Toaster
            position={position}
            reverseOrder={reverseOrder}
            gutter={gutter}
            containerClassName={containerClassName}
            toastOptions={toastOptions ? $$(toastOptions) : undefined}
            containerStyle={containerStyle ? $$(containerStyle) : undefined}
        />
    )
})

customElement('woby-toaster', ToasterCustomElement)

declare module 'woby' {
    namespace JSX {
        interface IntrinsicElements {
            'woby-toaster': ElementAttributes<typeof ToasterCustomElement>
        }
    }
}

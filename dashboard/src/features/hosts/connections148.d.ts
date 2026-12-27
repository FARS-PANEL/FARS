import type {ComponentType} from 'react'
export function connections(runtime: typeof import("react")): Record<'Head'|'Tabs'|'List',ComponentType<any>>

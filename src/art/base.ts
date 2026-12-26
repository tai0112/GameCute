export const INK = '#6B3F58'
/** Nét viền nâu mận dùng chung cho mọi hình. */
export const line = { stroke: INK, strokeWidth: 2.2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
export const thin = { ...line, strokeWidth: 1.6 } as const

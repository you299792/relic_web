/** Item id to where its node sits in the graph. The shared sync-rows file imports this type. */
export type SavedPositions = Readonly<Record<string, { x: number; y: number }>>

/** Holds a state object that is replaced, never changed. Fits React's `useSyncExternalStore`. */
export declare class Store<S extends object> {
    #private;
    constructor(state: S);
    getState: () => Readonly<S>;
    /** Calls `listener` after each change. Returns a function that stops it. */
    subscribe: (listener: () => void) => (() => void);
    protected setState(patch: Partial<S>): void;
}

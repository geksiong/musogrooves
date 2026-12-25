/** Holds a state object that is replaced, never changed. Fits React's `useSyncExternalStore`. */
export class Store {
    #state;
    #listeners = new Set();
    constructor(state) {
        this.#state = state;
    }
    getState = () => this.#state;
    /** Calls `listener` after each change. Returns a function that stops it. */
    subscribe = (listener) => {
        this.#listeners.add(listener);
        return () => { this.#listeners.delete(listener); };
    };
    setState(patch) {
        const keys = Object.keys(patch);
        if (keys.every(key => Object.is(patch[key], this.#state[key])))
            return;
        this.#state = { ...this.#state, ...patch };
        for (const listener of [...this.#listeners])
            listener();
    }
}
//# sourceMappingURL=store.js.map
export type EventMap = Record<string, unknown>;
export type EventListener<Payload> = (payload: Payload) => void;

export class TypedEventEmitter<Events extends EventMap> {
  private listeners = new Map<keyof Events, Set<EventListener<any>>>();

  public on<Key extends keyof Events>(type: Key, listener: EventListener<Events[Key]>): () => void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(listener);
    return () => {
      this.off(type, listener);
    };
  }

  public off<Key extends keyof Events>(type: Key, listener?: EventListener<Events[Key]>): void {
    if (!listener) {
      this.listeners.delete(type);
      return;
    }
    const set = this.listeners.get(type);
    if (!set) return;
    set.delete(listener);
    if (set.size === 0) {
      this.listeners.delete(type);
    }
  }

  public emit<Key extends keyof Events>(type: Key, payload: Events[Key]): void {
    const set = this.listeners.get(type);
    if (!set || set.size === 0) return;
    for (const listener of Array.from(set)) {
      listener(payload);
    }
  }

  public clear(): void {
    this.listeners.clear();
  }
}

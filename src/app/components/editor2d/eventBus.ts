// Page-object interaction event bus.
//
// Used by the runtime to wire up cross-node interactions configured in the
// "events" tab of the right inspector. Each Editor2DNode can subscribe to a
// channel; nodes (or scripts) emit on a channel to trigger the listeners.

type Listener = (payload: any) => void;

const channels = new Map<string, Set<Listener>>();

export function emit(channel: string, payload?: any) {
  channels.get(channel)?.forEach(fn => {
    try { fn(payload); } catch (err) { console.warn('[eventBus]', err); }
  });
}

export function on(channel: string, fn: Listener): () => void {
  let set = channels.get(channel);
  if (!set) { set = new Set(); channels.set(channel, set); }
  set.add(fn);
  return () => set!.delete(fn);
}

export function clear(channel?: string) {
  if (channel) channels.delete(channel);
  else channels.clear();
}

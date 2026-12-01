// Practice #12 — which app the entry point shows. Default: Practice #12; "#v11" keeps the Practice #11 app reachable.
export type View = 'p12' | 'v11';

export function viewForHash(hash: string): View {
  return hash === '#v11' ? 'v11' : 'p12';
}

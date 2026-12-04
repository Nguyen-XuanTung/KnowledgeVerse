import type { ConceptEdge, ConceptNode, RelationType } from '../schemas/index.ts';

export interface GraphPathStep {
  node: ConceptNode;
  viaEdge?: ConceptEdge;
}

export function validatePrerequisiteDag(edges: ConceptEdge[]): string[] | null {
  const adj = new Map<string, string[]>();
  for (const edge of edges) {
    if (edge.relation !== 'prerequisite') continue;
    const list = adj.get(edge.source) ?? [];
    list.push(edge.target);
    adj.set(edge.source, list);
  }

  const color = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];

  function dfs(u: string): string[] | null {
    color.set(u, 1);
    stack.push(u);
    for (const v of adj.get(u) ?? []) {
      const c = color.get(v) ?? 0;
      if (c === 1) return [...stack.slice(stack.indexOf(v)), v];
      if (c === 0) {
        const res = dfs(v);
        if (res) return res;
      }
    }
    stack.pop();
    color.set(u, 2);
    return null;
  }

  for (const node of adj.keys()) {
    if ((color.get(node) ?? 0) === 0) {
      const cycle = dfs(node);
      if (cycle) return cycle;
    }
  }
  return null;
}

export function getNeighbors(
  nodeId: string,
  concepts: ConceptNode[],
  edges: ConceptEdge[],
  relationFilter?: RelationType,
): Array<{ node: ConceptNode; edge: ConceptEdge; direction: 'outgoing' | 'incoming' }> {
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const result: Array<{ node: ConceptNode; edge: ConceptEdge; direction: 'outgoing' | 'incoming' }> = [];

  for (const edge of edges) {
    if (relationFilter && edge.relation !== relationFilter) continue;
    if (edge.source === nodeId) {
      const target = byId.get(edge.target);
      if (target) result.push({ node: target, edge, direction: 'outgoing' });
    } else if (edge.target === nodeId) {
      const source = byId.get(edge.source);
      if (source) result.push({ node: source, edge, direction: 'incoming' });
    }
  }
  return result;
}

export function findConceptualPath(
  startId: string,
  endId: string,
  concepts: ConceptNode[],
  edges: ConceptEdge[],
): GraphPathStep[] {
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const startNode = byId.get(startId);
  const endNode = byId.get(endId);
  if (!startNode || !endNode) return [];
  if (startId === endId) return [{ node: startNode }];

  const adj = new Map<string, Array<{ nextId: string; edge: ConceptEdge }>>();
  for (const edge of edges) {
    const fwd = adj.get(edge.source) ?? [];
    fwd.push({ nextId: edge.target, edge });
    adj.set(edge.source, fwd);

    const rev = adj.get(edge.target) ?? [];
    rev.push({ nextId: edge.source, edge });
    adj.set(edge.target, rev);
  }

  const visited = new Set<string>([startId]);
  const parent = new Map<string, { prevId: string; edge: ConceptEdge }>();
  const queue: string[] = [startId];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === endId) break;
    for (const item of adj.get(cur) ?? []) {
      if (!visited.has(item.nextId)) {
        visited.add(item.nextId);
        parent.set(item.nextId, { prevId: cur, edge: item.edge });
        queue.push(item.nextId);
      }
    }
  }

  if (!visited.has(endId)) return [];

  const path: GraphPathStep[] = [];
  let cursor: string | undefined = endId;
  while (cursor) {
    const node = byId.get(cursor);
    const link = parent.get(cursor);
    if (node) {
      path.unshift({ node, viaEdge: link?.edge });
    }
    cursor = link?.prevId;
  }
  return path;
}

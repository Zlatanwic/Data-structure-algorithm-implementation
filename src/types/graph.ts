export interface Node {
  id: string;
  label: string;
  inDegree: number;
  ve: number;
  vl: number;
  status: 'normal' | 'in-queue' | 'processing' | 'done' | 'critical';
}

export interface Edge {
  source: string;
  target: string;
  weight: number;
  status: 'normal' | 'critical';
}

// 用于邻接表展示
export interface AdjacencyListItem {
  target: string;
  weight: number;
}
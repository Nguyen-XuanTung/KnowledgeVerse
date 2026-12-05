export type SimCategory =
  | 'astronomy_physics'
  | 'chemistry_biology'
  | 'earth_environment'
  | 'math_probability'
  | 'economics_finance'
  | 'tech_ai';

export interface SimParamDef {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit?: string;
}

export interface SimReadout {
  label: string;
  value: string;
  unit?: string;
}

export type SimShape =
  | { kind: 'circle'; x: number; y: number; r: number; fill?: string; stroke?: string; strokeWidth?: number; label?: string }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; stroke: string; strokeWidth?: number; dashed?: boolean }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; fill?: string; stroke?: string; strokeWidth?: number; label?: string }
  | { kind: 'polyline'; points: Array<[number, number]>; stroke: string; strokeWidth?: number; fill?: string }
  | { kind: 'text'; x: number; y: number; text: string; color?: string; size?: number; align?: 'left' | 'center' | 'right' };

export interface SimFrame {
  width: number;
  height: number;
  background?: string;
  shapes: SimShape[];
  readouts: SimReadout[];
  interpretation: string;
}

export interface SimSpec {
  id: string;
  order: number;
  title: string;
  category: SimCategory;
  modelType: 'quantitative' | 'illustrative_model';
  originScope?: 'core' | 'what_if';
  animated: boolean;
  explorationQuestion: string;
  modelExplanation: string;
  parameters: SimParamDef[];
  formulaLatex: string;
  formulaMeaning: string;
  assumptions: string[];
  limitations: string[];
  challengePrompt: string;
  relatedLessonIds: string[];
}

export type SimComputeFn = (params: Record<string, number>, timeSec: number, stepIndex: number) => SimFrame;

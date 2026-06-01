/**
 * React context for the RenderProfiler.
 * Provides the engine instance and highlight mode toggle to the tree.
 */
import React from 'react';
import {RenderEngine} from '../engine';

export interface RenderProfilerContextValue {
  engine: RenderEngine;
  enabled: boolean;
  highlightEnabled: boolean;
  /** Toggle the visual highlight mode */
  setHighlightEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  /** Subscribe to highlight events for a specific component */
  subscribeHighlight: (
    componentName: string,
    cb: (wasted: boolean, duration: number) => void,
  ) => () => void;
  /** Notify that a component just rendered (for highlight flash) */
  notifyRender: (componentName: string, wasted: boolean, duration: number) => void;
}

export const RenderProfilerContext = React.createContext<RenderProfilerContextValue | null>(
  null,
);

import { Component, type ReactNode } from 'react';
import { probeWebGL } from '../lib/deviceTier';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}
interface State {
  hasError: boolean;
}

/** Keeps the HTML portfolio accessible if the WebGL scene fails to initialize. */
export class SceneErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('WebGL scene failed to render:', error);
  }

  render() {
    if (this.state.hasError) return this.props.fallback ?? null;
    return this.props.children;
  }
}

export function isWebGLAvailable(): boolean {
  return probeWebGL().available;
}

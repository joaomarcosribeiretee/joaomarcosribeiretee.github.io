import { Component } from "react";

// Any WebGL failure just removes the 3D piece; the page works without it.
export default class SafeBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

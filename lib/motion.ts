// Μικρή κίνηση με κώδικα. Δεν γίνεται τίποτα όταν η συσκευή ζητά λιγότερη κίνηση.
export const animate = (el: Element | null | undefined, frames: Keyframe[], options: KeyframeAnimationOptions) =>
  el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? el.animate(frames, options) : null;

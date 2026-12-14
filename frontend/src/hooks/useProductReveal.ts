import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

export function useProductReveal(ready = true) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!ready || !scope.current) return;
    const targets = scope.current.querySelectorAll('.product-reveal');
    if (!targets.length) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.fromTo(
      targets,
      { autoAlpha: reduceMotion ? 1 : 0, y: reduceMotion ? 0 : 10 },
      { autoAlpha: 1, y: 0, duration: reduceMotion ? 0 : 0.35, stagger: reduceMotion ? 0 : 0.045, ease: 'power2.out', clearProps: 'transform,opacity,visibility' },
    );
  }, { dependencies: [ready], scope, revertOnUpdate: true });

  return scope;
}

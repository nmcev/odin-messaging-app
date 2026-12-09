import { DependencyList, RefObject, useEffect, useLayoutEffect, useRef } from 'react';

// how close to the bottom (px) still counts as "at the bottom"
const NEAR_BOTTOM_PX = 80;

/**
 * Keep a scrolling chat at its newest message.
 *
 * Jumping to the bottom once isn't enough: photos and maps load afterwards and grow
 * taller, and on phones the address bar/keyboard resizes the chat, which used to leave
 * people in the middle of the conversation. So while the reader is at the bottom we
 * follow any size change; once they scroll up to read older messages we leave them be.
 *
 * `deps` (e.g. the message list) jump to the bottom whenever they change.
 */
export const useStickToBottom = (
  containerRef: RefObject<HTMLElement>,
  contentRef: RefObject<HTMLElement>,
  deps: DependencyList
) => {
  const stuck = useRef(true);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    stuck.current = true;
    el.scrollTop = el.scrollHeight;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  // re-attached when deps change, so it also starts once the chat first renders
  useEffect(() => {
    const el = containerRef.current;
    const content = contentRef.current;
    if (!el || !content) return;

    // Only an upward move means the reader left the bottom. Measuring "distance from bottom"
    // on each scroll event isn't enough: if fonts or photos make the chat taller before that
    // event runs, the distance looks large and we'd wrongly stop following.
    let lastTop = el.scrollTop;
    const onScroll = () => {
      const top = el.scrollTop;
      if (top < lastTop - 1) {
        stuck.current = el.scrollHeight - top - el.clientHeight < NEAR_BOTTOM_PX;
      } else if (el.scrollHeight - top - el.clientHeight < NEAR_BOTTOM_PX) {
        stuck.current = true; // scrolled back down to the newest message
      }
      lastTop = top;
    };
    const observer = new ResizeObserver(() => {
      if (stuck.current) el.scrollTop = el.scrollHeight;
      // a shrinking chat can move scrollTop up on its own; that isn't the reader scrolling
      lastTop = el.scrollTop;
    });
    observer.observe(el); // the chat itself resized (address bar, keyboard, rotation)
    observer.observe(content); // a picture or map finished loading

    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
};

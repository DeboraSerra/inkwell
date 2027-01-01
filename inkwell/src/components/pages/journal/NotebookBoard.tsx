// The cover under a notebook's only page, bound on the left, where the page before peeks out.
export const NotebookBoard = () => (
  <>
    <div aria-hidden className='absolute -inset-2 -z-10 rounded-r-xl bg-big-stone-800 @4xl:left-1/2' />
    <div aria-hidden className='notebook paper absolute inset-y-0 -left-2 -z-10 w-2 @4xl:hidden'>
      <div className='absolute inset-0 bg-linear-to-l from-merino-900/30 to-merino-900/10' />
    </div>
  </>
);

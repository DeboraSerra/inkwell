// The gold ribbon on the book of the year (11h7).
export const Rosette = ({ className }: Readonly<{ className?: string }>) => (
  <svg aria-hidden viewBox='0 0 40 54' className={className}>
    <path
      d='M10 26 4 52l8-4 6 6 4-24zM30 26l6 26-8-4-6 6-4-24z'
      className='fill-anzac-600'
    />
    <circle
      cx='20'
      cy='19'
      r='17'
      strokeDasharray='4.45 2.23'
      className='fill-anzac-500 stroke-anzac-600 stroke-3'
    />
    <circle cx='20' cy='19' r='12.5' className='fill-anzac-300' />
    <path
      d='m20 10 2.7 5.6 6.1.8-4.5 4.2 1.2 6.1-5.5-3-5.5 3 1.2-6.1-4.5-4.2 6.1-.8z'
      className='fill-anzac-800'
    />
  </svg>
);

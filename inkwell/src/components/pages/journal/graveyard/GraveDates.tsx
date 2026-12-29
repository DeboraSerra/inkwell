// When a book was read, or "? – ?" when it isn't known (asked by the user).
export const GraveDates = ({ dates }: Readonly<{ dates: string | null }>) =>
  dates ?? (
    <>
      <span aria-hidden>? – ?</span>
      <span className='sr-only'>dates unknown</span>
    </>
  );

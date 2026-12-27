import { Paper } from "./Paper";

export const Journal = ({ year }: Readonly<{ year: number }>) => (
  <Paper title={`Reading journal ${year}`} className='mx-auto max-w-2xl'>
    <p>
      A notebook for the books of {year}. Its pages come here one by one.
    </p>
  </Paper>
);

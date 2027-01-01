const DOES = [
  "Brings in your Kindle library, and finds the rest by title or barcode",
  "Keeps your TBR, your wishlist and every read, with its dates",
  "Follows your progress, your streak and your goals",
  "Picks your next book, when you can't",
  "Turns each year into a notebook like this one",
];

// What the app is, on the first page of the example journal (F32e).
export const AboutInkwell = () => (
  <div className='mx-auto flex max-w-md flex-col gap-3 leading-5 @max-xs:text-base @4xl:gap-4 @4xl:text-xl @4xl:leading-6 @4xl:[@media(min-height:850px)]:gap-5 @4xl:[@media(min-height:850px)]:text-2xl @4xl:[@media(min-height:850px)]:leading-8'>
    <p>Inkwell is a reading journal that fills itself in as you read.</p>
    <ul className='flex flex-col gap-2.5'>
      {DOES.map((line) => (
        <li key={line} className='flex gap-2.5'>
          <span aria-hidden className='text-accent'>
            ✦
          </span>
          {line}
        </li>
      ))}
    </ul>
    <p>The next pages are an example: a year of classics, by a reader who was never there. Turn them, and press on what you see.</p>
  </div>
);

const WHY = [
  "I have over 1,000 books on my Kindle, and I could never pick one or keep track of them. So I started building an app for that.",
  "Then the year was ending, and my feed was full of beautiful paper journals. I loved them, but they take so much work. Why not have my app make one for me?",
  "I also wanted reaching a goal to come with more than a little dance alone in my room.",
  "Now there are fireworks.",
];

// Why it was made, from the answers of who made it, who approved the text: don't reword it.
export const WhyInkwell = () => (
  <div className='mx-auto flex max-w-md flex-col gap-2.5 leading-5 @max-xs:gap-2 @max-xs:text-base @max-xs:leading-4.5 @4xl:gap-3 @4xl:text-xl @4xl:leading-6 @4xl:[@media(min-height:850px)]:gap-4 @4xl:[@media(min-height:850px)]:text-2xl @4xl:[@media(min-height:850px)]:leading-7'>
    {WHY.map((paragraph) => (
      <p key={paragraph}>{paragraph}</p>
    ))}
  </div>
);

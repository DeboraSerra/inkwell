import type { Metadata } from "next";
import Link from "next/link";

// Public, so the Chrome Web Store listing can link to it. Keep it true to what
// the app and extension actually do: update it when that changes.
export const metadata: Metadata = {
  title: "Privacy · Inkwell",
  description: "What Inkwell and its Kindle import extension collect, and where it goes.",
  robots: { index: true },
  alternates: { canonical: "/privacy" },
};

const LAST_UPDATED = "1 January 2027";

function Section({ title, children }: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <section className='space-y-2'>
      <h2 className='text-lg font-semibold'>{title}</h2>
      {children}
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main className='mx-auto w-full max-w-2xl space-y-8 px-4 py-10 text-sm leading-relaxed'>
      <header className='space-y-2'>
        <h1 className='text-3xl font-semibold'>Privacy</h1>
        <p className='text-muted-foreground'>Last updated {LAST_UPDATED}</p>
        <p>
          Inkwell is a personal reading journal. This page explains what it stores, what its Kindle
          import extension reads, and where that data goes. Inkwell has no ads and no analytics, and
          it doesn’t sell or share your data.
        </p>
      </header>

      <Section title='Visiting without an account'>
        <p>
          Anyone can open Inkwell’s home page, and nothing about you is stored when you do. Its
          shelves have some books from Inkwell’s shared catalog, picked at random. Nothing says who
          added or read them, and personal documents are never among them. The journal there is an
          example with made-up reading. If you pause the page’s movement, your browser remembers it,
          and Inkwell isn’t told.
        </p>
        <p>
          There and in the rest of the app, some covers are loaded by your browser from the site
          they’re on, such as Amazon, which can then see your IP address, as with any image on the web.
        </p>
      </Section>

      <Section title='Your account'>
        <p>
          You sign in with Google or with an email and password, through Firebase Authentication.
          Inkwell keeps your email address, and your name and profile photo when Google provides
          them, so it can show who’s signed in. Your session is kept in a secure cookie.
        </p>
        <p>
          When you create an account with an email, you can also give your name and birthday. Both are
          optional. In settings you can add, change or remove your name, photo and birthday. Inkwell also stores your timezone, taken from your browser each time it changes, so that
          days start and end when yours do. These stay in Inkwell and are deleted with your account. A photo is only stored as the address of an image, which your browser loads
          from the site it’s on.
        </p>
      </Section>

      <Section title='Your library'>
        <p>
          Inkwell stores the books you add, and for each one the list it’s on, the formats you own,
          your read dates, the days you read it, how far you got and how you track it, when you got it, when it entered or left your TBR, an audiobook’s
          length, and any cover, authors, publisher, page
          count, genre, trope or tags you edit. It also stores the reading goals you set for each year, the message on each year’s journal cover, the series you track in it, the challenges you start and those you write yourself, the books you pick for each month and which of them you liked more, the epitaphs you write for books you gave up on, the ratings you give to finished books (the spice rating too), the formats you read them in, the reviews you write of them and which dashboard sections you hide. Only you can see your library, goals and journal.
        </p>
        <p>
          When you look up a book by ISBN or search for one, the ISBN or the words you typed are sent
          to Open Library and Google Books to find its details and cover. To find a synopsis for a
          book that doesn’t have one, its ISBN or its Open Library or Google Books identifier is sent
          to them too. To find the publisher of a book that was finished, its ISBN, or its title and
          author, are sent to them, except for your personal documents. Nothing about you is sent with them.
        </p>
      </Section>

      <Section title='Sharing your wishlist'>
        <p>
          Your wishlist is private unless you make it public in settings or on the dashboard. Then
          anyone with its link can see your name (or, without one, your email address before the
          “@”) and the covers, titles and authors of the books on it, with the ones you marked as most
          wanted listed first, and nothing else: not your
          full email, your other lists or your personal documents. The link is
          kept out of search engines. Turning sharing off stops the link from working, and turning it
          on again makes a new one.
        </p>
      </Section>

      <Section title='Genres, tropes and tags'>
        <p>
          Inkwell suggests a genre, a trope, tags, a length and a language for each book with Anthropic’s Claude
          API. For that, a book’s title, subtitle, authors, publication year, page count and synopsis
          are sent to Anthropic: once per book, or up to three times if a suggestion fails. For books added before
          Inkwell suggested languages, the title and subtitle are sent once more. Books in Inkwell’s shared catalog are sent on their own. Your
          personal documents from the Docs tab are only sent when you choose “Enrich with AI” for them, one
          or a selection, and then only those details, never the file itself. Nothing about you is sent: not your
          account, your lists, your dates, or the genres, tropes and tags you set yourself.
        </p>
        <p>
          The genres and tropes come only from Inkwell’s own lists. The ones you set for a book are
          yours alone and are never replaced by a suggestion.
        </p>
      </Section>

      <Section title='The Kindle import extension'>
        <p>
          The Inkwell Kindle import extension for Chrome runs only when you click it, and only on
          the page you clicked it on. On Amazon’s “Manage Your Content and Devices” list, it reads
          each item’s title, authors, cover image address, Amazon identifier (ASIN) and the date
          you acquired it. It sends
          them to your Inkwell address, using the API token you created in Inkwell’s settings, to
          add them to your library. Personal documents from the Docs tab are kept private to you.
        </p>
        <p>
          The extension stores your Inkwell address and API token in Chrome’s local storage on your
          computer. It doesn’t read any other page, your browsing history, or your Amazon account
          details, and it sends nothing anywhere except your Inkwell address.
        </p>
        <p>
          API tokens are stored by Inkwell only as a one-way hash, and you can revoke one at any time
          in Settings.
        </p>
      </Section>

      <Section title='Where your data is kept'>
        <p>
          Inkwell runs on Vercel, and your data is stored in a Postgres database hosted by Supabase.
          Sign-in is handled by Google’s Firebase Authentication, and the book suggestions by
          Anthropic. Each of them processes data only to provide that service.
        </p>
      </Section>

      <Section title='Deleting your data'>
        <p>
          You can delete any book from your library, and revoke API tokens, in the app at any time.
          To delete your whole account and everything in it, contact the developer through the
          extension’s Chrome Web Store listing.
        </p>
      </Section>

      <p>
        <Link href='/' className='underline'>
          Back to Inkwell
        </Link>
      </p>
    </main>
  );
}

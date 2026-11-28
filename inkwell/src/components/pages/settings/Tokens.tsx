import { revokeApiToken } from "@/server/auth/auth.controller";
import { requireUser } from "@/server/auth/auth.guard";
import { listApiTokens } from "@/server/auth/auth.service";
import { showExtensionGuide } from "@/server/dashboard/dashboard.controller";
import { EXTENSION_GUIDE_COOKIE, showsExtensionGuide } from "@/server/dashboard/extension-guide.rules";
import { cookies } from "next/headers";
import { Button } from "../../ui/button";
import CreateTokenForm from "./CreateTokenForm";

const formatDate = (date: Date) =>
  date.toLocaleDateString("en", { dateStyle: "medium" });

export const Tokens = async () => {
  const user = await requireUser();
  const [tokens, store] = await Promise.all([listApiTokens(user.id), cookies()]);
  const guideHidden = !showsExtensionGuide(store.get(EXTENSION_GUIDE_COOKIE)?.value);
  return (
    <div className='space-y-8'>
      <section className='space-y-4'>
        <div className='space-y-1'>
          <h2 className='text-lg font-semibold'>API tokens</h2>
          <p className='text-sm text-muted-foreground'>
            The Chrome extension uses a token to add your Kindle books to your
            library. Paste it into the extension&apos;s options page.
          </p>
        </div>

        <CreateTokenForm />

        {tokens.length > 0 && (
          <ul className='divide-y rounded-lg border'>
            {tokens.map((token) => (
              <li key={token.id} className='flex items-center gap-4 px-4 py-3'>
                <div className='min-w-0 flex-1'>
                  <p className='truncate font-medium'>{token.name}</p>
                  <p className='text-sm text-muted-foreground'>
                    <code>{token.prefix}…</code> · created{" "}
                    {formatDate(token.createdAt)}
                    {" · "}
                    {token.lastUsedAt
                      ? `last used ${formatDate(token.lastUsedAt)}`
                      : "never used"}
                  </p>
                </div>
                <form action={revokeApiToken}>
                  <input type='hidden' name='tokenId' value={token.id} />
                  <Button type='submit' variant='destructive' size='sm'>
                    Revoke
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      {guideHidden && (
        <form action={showExtensionGuide}>
          <Button type='submit' variant='link' className='h-auto p-0'>
            Show the extension guide on the dashboard
          </Button>
        </form>
      )}
    </div>
  );
};

import { ExtensionGuide } from "@/components/common/ExtensionGuide";
import { revokeApiToken } from "@/server/auth/auth.controller";
import { requireUser } from "@/server/auth/auth.guard";
import { daysIn } from "@/server/auth/reader-day.rules";
import { listApiTokens } from "@/server/auth/auth.service";
import { extensionStoreUrl } from "@/server/dashboard/extension-guide.rules";
import { Button } from "../../ui/button";
import CreateTokenForm from "./CreateTokenForm";

// By the reader's timezone, since these are moments and not calendar dates.
const dateFormat = (timeZone: string | null) => {
  const format = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
  const toDay = daysIn(timeZone);
  return (moment: Date) => format.format(toDay(moment));
};

export const Tokens = async () => {
  const user = await requireUser();
  const tokens = await listApiTokens(user.id);
  const formatDate = dateFormat(user.timeZone);
  return (
    <section className='space-y-4'>
      <div className='space-y-1'>
        <h2 className='text-lg font-semibold'>API tokens</h2>
      </div>

      <ExtensionGuide isInSettings extensionUrl={extensionStoreUrl(process.env.NEXT_PUBLIC_EXTENSION_URL)} />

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
  );
};

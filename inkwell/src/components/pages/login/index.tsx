import Link from "next/link";
import { FieldSeparator } from "@/components/ui/field";
import EmailSignInForm from "./EmailSignInForm";
import GoogleSignInButton from "./GoogleSignInButton";

export const Login = ({ next, isNew }: Readonly<{ next: string | undefined; isNew?: boolean }>) => {
  return (
    <main className='flex flex-1 items-center justify-center px-4'>
      <div className='w-full max-w-sm space-y-6 text-center'>
        <div className='space-y-2'>
          <h1 className='text-3xl font-semibold'>Inkwell</h1>
          <p className='text-muted-foreground'>Your reading journal.</p>
        </div>
        <EmailSignInForm next={next} isNew={isNew} />
        <FieldSeparator className="mb-5">or</FieldSeparator>
        <GoogleSignInButton next={next} />
        <p className='text-xs text-muted-foreground'>
          <Link href='/privacy' className='underline'>
            Privacy
          </Link>
        </p>
      </div>
    </main>
  );
};

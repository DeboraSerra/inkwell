"use client";

import { PartialDateField } from "@/components/common/FormFields/PartialDateField";
import { TextField } from "@/components/common/FormFields/TextField";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { DatePrecision } from "@/generated/prisma/enums";
import { useBrowserTimeZone } from "@/hooks/use-browser-time-zone";
import { useIsMobile } from "@/hooks/use-mobile";
import { usePhotoPreview } from "@/hooks/use-photo-preview";
import { useSmoothHeight } from "@/hooks/use-smooth-height";
import { birthDateText, timeZoneLabel } from "@/lib/profile-text";
import { updateProfile } from "@/server/auth/auth.controller";
import { toDateValues } from "@/server/library/partial-date.rules";
import type { SaveProfileState } from "@/types/auth.type";
import type { ProfileDetailsProps } from "@/types/ui.type";
import { Edit } from "lucide-react";
import {
  type ReactNode,
  type SubmitEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";
import { Section } from "../Section";
import { ProfilePhoto } from "./ProfilePhoto";
import { TimeZoneField } from "./TimeZoneField";

const Detail = ({
  title,
  value,
}: Readonly<{ title: string; value: string | null }>) => (
  <div className='flex flex-col gap-1.5'>
    <h3 className='text-sm leading-snug font-medium text-muted-foreground'>
      {title}
    </h3>
    <p className='flex min-h-8 items-center wrap-anywhere'>
      {value ?? <span className='text-muted-foreground'>Not set</span>}
    </p>
  </div>
);

// What's stored about the reader (Phase 10b), which the Edit button turns into
// fields. A blank one is cleared. The email belongs to the sign-in account, so
// it can't be changed here.
export const ProfileDetails = ({
  name,
  email,
  photoUrl,
  birthDate,
  timeZone: savedTimeZone,
}: Readonly<ProfileDetailsProps>) => {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  const [isEditing, setIsEditing] = useState(false);
  const [problem, setProblem] = useState<SaveProfileState>({});
  const [isSaving, startSaving] = useTransition();
  // Stored for a reader with none by useDefaultTimeZone, in BooksContext.
  const browserTimeZone = useBrowserTimeZone();
  const timeZone = savedTimeZone ?? browserTimeZone;
  const { box, remember } = useSmoothHeight<HTMLElement>(
    isEditing ? problem : null,
  );

  const isMobile = useIsMobile();
  const photo = usePhotoPreview(photoUrl);
  const shownPhoto = isEditing ? photo.preview : photoUrl;

  // What had the focus is gone after each switch.
  useEffect(() => {
    if (isEditing)
      form.current
        ?.querySelector<HTMLInputElement>("input[name=name]")
        ?.focus();
    else if (wasEditing.current) editButton.current?.focus();
    wasEditing.current = isEditing;
  }, [isEditing]);

  const close = () => {
    remember();
    setProblem({});
    setIsEditing(false);
  };

  // Not a form action: React resets those, which would lose what was typed
  // when the server rejects it.
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Ignored rather than disabled while saving, which would drop the focus.
    if (isSaving) return;
    const fields = new FormData(event.currentTarget);
    startSaving(async () => {
      const result = await updateProfile({}, fields);
      if (!result.saved) {
        remember();
        setProblem(result);
        return;
      }
      close();
      toast.add({ description: "Your profile is saved." });
    });
  };

  // The photo starts again from the saved one, whatever was tried before.
  const open = () => {
    remember();
    photo.reset();
    setIsEditing(true);
  };

  const header = (actions: ReactNode) => (
    <div className='flex min-h-10 flex-wrap items-center justify-between gap-2'>
      <p className='text-muted-foreground wrap-anywhere'>{email}</p>
      <div className='ml-auto flex gap-2'>{actions}</div>
    </div>
  );

  // Under the photo, or on a phone in the form, under the email and buttons. It
  // starts from what was typed, which turning the phone would otherwise lose.
  const photoField = (
    <TextField
      form={`${id}-form`}
      id={`${id}-photo`}
      name='photoUrl'
      label='Photo address'
      info='The address of an image, starting with https://. Leave it blank for no photo.'
      defaultValue={photo.typed}
      autoComplete='off'
      onChange={(event) => photo.setTyped(event.currentTarget.value)}
      error={problem.errors?.photoUrl}
    />
  );

  return (
    <Section
      ref={box}
      title='Profile'
      className='md:min-h-79.25 lg:min-h-73.5'
      aside={
        <>
          <ProfilePhoto
            initial={(name ?? email).charAt(0)}
            url={shownPhoto}
            large={isEditing || shownPhoto !== null}
          />
          {isEditing && !isMobile && (
            <div className='w-52 **:data-[slot=field-label]:text-muted-foreground'>
              {photoField}
            </div>
          )}
        </>
      }
      contentClassName='md:max-w-[50%]'
    >
      {isEditing ? (
        <form
          id={`${id}-form`}
          ref={form}
          onSubmit={handleSubmit}
          noValidate
          aria-label='Edit profile'
          aria-busy={isSaving}
          className='flex flex-col gap-3 **:data-[slot=field-label]:text-muted-foreground'
        >
          {header(
            <>
              <Button type='button' variant='secondary' onClick={close}>
                Cancel
              </Button>
              <Button type='submit'>Save</Button>
            </>,
          )}
          {isMobile && photoField}
          <TextField
            id={`${id}-name`}
            name='name'
            label='Name'
            defaultValue={name ?? ""}
            autoComplete='name'
            error={problem.errors?.name}
          />
          <PartialDateField
            name='birth'
            legend='Birthday'
            labelClassName='text-muted-foreground'
            hidePartLabels
            values={toDateValues("birth", birthDate, DatePrecision.DAY)}
            error={problem.errors?.birthDate}
          />
          <TimeZoneField value={timeZone} error={problem.errors?.timeZone} />
          {problem.error && (
            <p role='alert' className='text-sm text-destructive'>
              {problem.error}
            </p>
          )}
        </form>
      ) : (
        <div className='flex flex-col gap-3'>
          {header(
            <Button
              ref={editButton}
              type='button'
              variant='ghost'
              size='icon'
              aria-label='Edit profile'
              onClick={open}
            >
              <Edit size={16} />
            </Button>,
          )}
          <Detail title='Name' value={name} />
          <Detail
            title='Birthday'
            value={birthDate && birthDateText(birthDate)}
          />
          <Detail
            title='Timezone'
            value={timeZone && timeZoneLabel(timeZone)}
          />
        </div>
      )}
    </Section>
  );
};

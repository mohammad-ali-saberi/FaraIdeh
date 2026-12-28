import { useId } from 'react';

const inputClassName =
  'w-full rounded-lg border border-control-disabled-border bg-white p-3 text-text-description focus-visible:outline-2 focus-visible:outline-blue-500';

export default function AdminReauthenticationFields() {
  const id = useId();
  return (
    <fieldset className="col-span-full grid grid-cols-1 gap-4 rounded-lg border border-control-disabled-border p-4 font-iranYekan lg:grid-cols-2">
      <legend className="px-2 text-sm font-semibold">تأیید هویت مدیر</legend>
      <label className="grid gap-2 text-sm" htmlFor={`${id}-password`}>
        رمز عبور فعلی شما
        <input
          id={`${id}-password`}
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          className={inputClassName}
          required
        />
      </label>
      <label className="grid gap-2 text-sm" htmlFor={`${id}-code`}>
        کد تازهٔ برنامهٔ احراز هویت
        <input
          id={`${id}-code`}
          name="authenticatorCode"
          type="text"
          dir="ltr"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          className={inputClassName}
          required
        />
      </label>
    </fieldset>
  );
}

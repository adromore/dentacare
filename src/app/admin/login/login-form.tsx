"use client";

import { useActionState } from "react";
import { LockKeyhole } from "lucide-react";
import { loginAction } from "../actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Img } from "@/components/ui/misc";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null);
  return (
    <form action={action} className="card w-full max-w-sm space-y-4 p-6 sm:p-8">
      <div className="text-center">
        <Img src="/illustrations/tooth-mark.svg" alt="" className="mx-auto size-16" loading="eager" />
        <h1 className="mt-2 text-xl font-bold text-ink">Admin panel</h1>
        <p className="text-sm text-muted">Klinika boshqaruvi</p>
      </div>
      <Field label="Email">{(id) => <Input id={id} name="email" type="email" autoComplete="username" required />}</Field>
      <Field label="Parol">
        {(id) => <Input id={id} name="password" type="password" autoComplete="current-password" required />}
      </Field>
      {state?.error ? <p className="rounded-xl bg-danger-50 px-3 py-2 text-sm text-danger-600">{state.error}</p> : null}
      <Button type="submit" block size="lg" loading={pending}>
        <LockKeyhole /> Kirish
      </Button>
    </form>
  );
}

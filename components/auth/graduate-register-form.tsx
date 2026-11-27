"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, BadgeCheck, Hourglass, MailCheck } from "lucide-react";
import {
  createDiplomaUploadAction,
  registerGraduateAction,
  requestManualReviewAction,
  resendClaimCodeAction,
  startClaimAction,
  verifyClaimCodeAction,
} from "@/lib/auth/actions";
import {
  graduateRegisterSchema,
  type GraduateRegisterValues,
} from "@/lib/auth/schemas";
import {
  DIPLOMA_ACCEPT,
  DIPLOMA_RETENTION_DAYS,
  diplomaFileError,
  DIPLOMA_UPLOADS_ENABLED,
} from "@/lib/uploads/diploma-rules";
import { cn } from "@/lib/utils";
import { FileField } from "./file-field";
import { FormAlert } from "./form-alert";
import { PasswordField } from "./password-field";
import { PasswordStrength } from "./password-strength";
import { RegisterStepper } from "./register-stepper";
import { SubmitButton } from "./submit-button";
import { TextAreaField } from "./text-area-field";
import { TextField } from "./text-field";

type Field = FieldPath<GraduateRegisterValues>;
type Claim = {
  token: string;
  route: "code" | "review";
  verified: boolean;
  maskedContact?: string;
  channel?: "email" | "sms";
  demoHint?: string;
  uploadId?: string;
};
type Outcome = "verify_email" | "pending_review";

const steps: { title: string; fields: Field[] }[] = [
  {
    title: "Find your record",
    fields: ["studentNumber", "lastName", "graduationYear"],
  },
  {
    title: "Verify it's you",
    fields: ["code", "evidenceNote", "diplomaConsent"],
  },
  { title: "Create account", fields: ["email", "password", "confirmPassword"] },
  { title: "Agree", fields: ["consent"] },
];
const last = steps.length - 1;
const stepOfField = (f: string) =>
  steps.findIndex((s) => (s.fields as string[]).includes(f));

const secondary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-foreground/70 px-6 font-medium transition-colors hover:bg-muted";
const linkButton =
  "text-sm font-medium text-primary underline-offset-4 hover:underline disabled:pointer-events-none disabled:text-muted-foreground disabled:no-underline";

export function GraduateRegisterForm() {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [claim, setClaim] = useState<Claim | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [done, setDone] = useState<{ outcome: Outcome; email: string } | null>(
    null,
  );

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    getValues,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<GraduateRegisterValues>({
    resolver: zodResolver(graduateRegisterSchema),
    mode: "onTouched",
    defaultValues: {
      studentNumber: "",
      lastName: "",
      graduationYear: "",
      code: "",
      evidenceNote: "",
      diplomaConsent: false,
      email: "",
      password: "",
      confirmPassword: "",
      consent: false,
    },
  });
  const values = watch();

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const clearProof = () => {
    setValue("code", "");
    setValue("diplomaConsent", false);
    setFile(null);
    setFileError(null);
  };

  const restart = (message: string) => {
    setClaim(null);
    clearProof();
    setStep(0);
    setFormError(message);
  };

  const chooseFile = (f: File | null) => {
    setFile(f);
    setFileError(f ? diplomaFileError(f) : null);
    setClaim((c) => (c ? { ...c, uploadId: undefined } : c)); // a different file needs a new upload
  };

  const next = async () => {
    setFormError(null);

    // 1 → 2: match the record. The server answers with how the person can prove it is theirs.
    if (step === 0) {
      if (!(await trigger(steps[0].fields))) return;
      const { studentNumber, lastName, graduationYear } = getValues();
      setBusy(true);
      const res = await startClaimAction({
        studentNumber,
        lastName,
        graduationYear,
      });
      setBusy(false);
      if (!res.ok) return setFormError(res.message);
      setClaim(
        res.route === "code"
          ? {
              token: res.claimToken,
              route: "code",
              verified: false,
              maskedContact: res.maskedContact,
              channel: res.channel,
              demoHint: res.demoHint,
            }
          : { token: res.claimToken, route: "review", verified: false },
      );
      setCooldown(30);
      setStep(1);
      return;
    }

    // 2 → 3: check the code, or upload the diploma for the coordinator.
    if (step === 1 && claim) {
      let current = claim;

      if (claim.route === "code" && !claim.verified) {
        const code = getValues("code").trim();
        if (!/^\d{6}$/.test(code))
          return setError("code", { message: "Enter the 6-digit code" });
        setBusy(true);
        const res = await verifyClaimCodeAction({
          claimToken: claim.token,
          code,
        });
        setBusy(false);
        if (!res.ok) {
          if (res.field === "claimToken") return restart(res.message);
          return setError("code", { message: res.message });
        }
        current = { ...claim, token: res.claimToken, verified: true };
      }

      if (claim.route === "review" && DIPLOMA_UPLOADS_ENABLED) {
        if (!file)
          return setFileError(
            "Upload your diploma or transcript so your coordinator can confirm it's you.",
          );
        const problem = diplomaFileError(file);
        if (problem) return setFileError(problem);
        if (!getValues("diplomaConsent"))
          return setError("diplomaConsent", {
            message: "Please agree to the upload to continue",
          });

        if (!claim.uploadId) {
          setBusy(true);
          const res = await createDiplomaUploadAction({
            claimToken: claim.token,
            fileName: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
          });
          if (!res.ok) {
            setBusy(false);
            if (res.field === "claimToken") return restart(res.message);
            return setFileError(res.message);
          }
          if (res.uploadUrl) {
            try {
              const put = await fetch(res.uploadUrl, {
                method: "PUT",
                body: file,
                headers: { "Content-Type": file.type },
              });
              if (!put.ok) throw new Error("upload failed");
            } catch {
              setBusy(false);
              return setFileError(
                "The upload didn't go through. Check your connection and try again.",
              );
            }
          }
          setBusy(false);
          current = { ...claim, uploadId: res.uploadId };
        }
      }

      setClaim(current);
      setStep(2);
      return;
    }

    if (await trigger(steps[step].fields)) setStep(step + 1);
  };

  const back = () => {
    if (step === 1) {
      setClaim(null);
      clearProof();
    }
    setFormError(null);
    setStep(step - 1);
  };

  const resend = async () => {
    if (!claim || cooldown > 0) return;
    setCooldown(30);
    const res = await resendClaimCodeAction({ claimToken: claim.token });
    if (!res.ok) return setFormError(res.message);
    if (res.demoHint) setClaim({ ...claim, demoHint: res.demoHint });
  };

  const chooseReview = async () => {
    if (!claim) return;
    setBusy(true);
    const res = await requestManualReviewAction({ claimToken: claim.token });
    setBusy(false);
    if (!res.ok) return restart(res.message);
    setClaim({ token: res.claimToken, route: "review", verified: false });
    setValue("code", "");
  };

  const submit = handleSubmit(
    async (data) => {
      if (!claim) return setStep(0);
      setFormError(null);
      const review = claim.route === "review";
      const res = await registerGraduateAction({
        claimToken: claim.token,
        email: data.email,
        password: data.password,
        confirmPassword: data.confirmPassword,
        consent: data.consent,
        evidenceNote: review ? data.evidenceNote : undefined,
        diplomaUploadId: review ? claim.uploadId : undefined,
        diplomaConsent: review ? data.diplomaConsent : undefined,
      });
      if (res.ok) return setDone({ outcome: res.outcome, email: data.email });
      if (res.field === "claimToken") return restart(res.message);
      if (res.field === "diploma") {
        setClaim({ ...claim, uploadId: undefined });
        setFileError(res.message);
        return setStep(1);
      }
      if (res.field && stepOfField(res.field) >= 0) {
        setError(res.field as Field, { message: res.message });
        return setStep(stepOfField(res.field));
      }
      setFormError(res.message);
    },
    (errs) => {
      const first = Object.keys(errs)[0];
      if (first && stepOfField(first) >= 0) setStep(stepOfField(first));
    },
  );

  /* ───── finished ───── */
  if (done) {
    const review = done.outcome === "pending_review";
    return (
      <div
        role="status"
        className="space-y-5 rounded-2xl bg-primary-soft p-7 motion-safe:animate-rise"
      >
        <span className="relative grid size-14 place-items-center rounded-full bg-primary text-primary-foreground">
          <span
            className="absolute inset-0 animate-ping rounded-full bg-primary/30 [animation-iteration-count:2] motion-reduce:hidden"
            aria-hidden="true"
          />
          {review ? (
            <Hourglass className="relative size-6" aria-hidden="true" />
          ) : (
            <MailCheck className="relative size-6" aria-hidden="true" />
          )}
        </span>
        {review ? (
          <>
            <div>
              <h2 className="text-2xl font-medium tracking-tight">
                Waiting for your coordinator
              </h2>
              <p className="mt-2 text-body">
                Your department coordinator will check your registration against
                your record. You can&apos;t sign in until they confirm it&apos;s
                you. Once they do, sign in with{" "}
                <b className="font-semibold text-foreground">{done.email}</b>.
              </p>
            </div>
            {DIPLOMA_UPLOADS_ENABLED && (
              <p className="text-sm text-body">
                Your diploma is visible only to your department coordinator, and
                is deleted within {DIPLOMA_RETENTION_DAYS} days after they decide.
              </p>
            )}
          </>
        ) : (
          <>
            <div>
              <h2 className="text-2xl font-medium tracking-tight">
                Check your email
              </h2>
              <p className="mt-2 text-body">
                We sent a verification link to{" "}
                <b className="font-semibold text-foreground">{done.email}</b>.
                Open it to activate your account, then sign in.
              </p>
            </div>
            <p className="text-sm text-body">
              Nothing there? Check your spam folder.
            </p>
          </>
        )}
        <Link
          href={review ? "/" : "/login"}
          className={cn(secondary, "bg-white")}
        >
          {review ? "Back to home" : "Go to sign in"}
        </Link>
      </div>
    );
  }

  /* ───── the steps ───── */
  const reviewRoute = claim?.route === "review";
  const summary: [string, string][] = [
    ["Student number", values.studentNumber],
    ["Last name", values.lastName],
    ["Graduated", values.graduationYear],
    ["Email", values.email],
    [
      "Confirmed by",
      reviewRoute ? "Your department coordinator" : "Code sent to your record",
    ],
  ];
  if (reviewRoute && file) summary.push(["Diploma", file.name]);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (busy) return;
        if (step < last) void next();
        else void submit(e);
      }}
    >
      <RegisterStepper steps={steps.map((s) => s.title)} current={step} />
      {formError && (
        <div className="mb-5">
          <FormAlert>{formError}</FormAlert>
        </div>
      )}

      <div
        key={step}
        className="space-y-5 motion-safe:animate-rise [animation-duration:0.5s]"
      >
        {step === 0 && (
          <>
            <TextField
              label="Student number"
              autoComplete="off"
              hint="As printed on your records or diploma."
              error={errors.studentNumber?.message}
              {...register("studentNumber")}
            />
            <TextField
              label="Last name"
              autoComplete="family-name"
              error={errors.lastName?.message}
              {...register("lastName")}
            />
            <TextField
              label="Year you graduated"
              inputMode="numeric"
              maxLength={4}
              placeholder="2024"
              error={errors.graduationYear?.message}
              {...register("graduationYear")}
            />
          </>
        )}

        {step === 1 && claim && !reviewRoute && (
          <>
            <p className="text-body">
              We found your record. For your protection, we sent a 6-digit code
              to the {claim.channel === "sms" ? "mobile number" : "email"} the
              university has on file:{" "}
              <b className="font-semibold text-foreground">
                {claim.maskedContact}
              </b>
              . It may not be the one you use today.
            </p>
            {claim.verified ? (
              <p className="flex items-center gap-2 rounded-xl bg-primary-soft p-4 font-medium text-primary-soft-foreground">
                <BadgeCheck className="size-5" aria-hidden="true" /> Code
                verified. You can continue.
              </p>
            ) : (
              <>
                <TextField
                  label="6-digit code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  className="text-center text-xl tracking-[0.4em] tabular-nums"
                  hint={claim.demoHint}
                  error={errors.code?.message}
                  {...register("code")}
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={resend}
                    disabled={cooldown > 0}
                    className={linkButton}
                  >
                    {cooldown > 0
                      ? `Resend code in ${cooldown}s`
                      : "Resend code"}
                  </button>
                  <button
                    type="button"
                    onClick={chooseReview}
                    disabled={busy}
                    className={linkButton}
                  >
                    I can&apos;t access that{" "}
                    {claim.channel === "sms" ? "number" : "email"}
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {step === 1 && claim && reviewRoute && (
          <>
            <p className="text-body">
              We found your record. Your department coordinator confirms every
              registration before the account can be used, by checking it
              against the registrar&apos;s record.
            </p>
            {DIPLOMA_UPLOADS_ENABLED && (<>
            <FileField
              label="Diploma or transcript"
              accept={DIPLOMA_ACCEPT}
              file={file}
              onChange={chooseFile}
              rules="PDF, JPG or PNG, up to 5 MB"
              hint="Your name, program and graduation date must be readable. You may cover anything else."
              error={fileError}
            />
            <div className="space-y-1.5">
              <label className="flex gap-3 rounded-xl border bg-white p-4 text-sm leading-relaxed">
                <input
                  type="checkbox"
                  aria-invalid={errors.diplomaConsent ? true : undefined}
                  aria-describedby={
                    errors.diplomaConsent ? "diploma-consent-error" : undefined
                  }
                  className="mt-0.5 size-5 shrink-0 accent-primary"
                  {...register("diplomaConsent")}
                />
                <span>
                  I agree to upload this document so my department coordinator
                  can confirm my identity. Only they can open it, and it is
                  deleted within {DIPLOMA_RETENTION_DAYS} days after they
                  decide.
                </span>
              </label>
              {errors.diplomaConsent && (
                <p
                  id="diploma-consent-error"
                  className="text-sm text-destructive"
                >
                  {errors.diplomaConsent.message}
                </p>
              )}
            </div>
            </>)}
            <TextAreaField
              label="Anything else? (optional)"
              hint="For example a phone number where your coordinator can reach you."
              maxLength={500}
              error={errors.evidenceNote?.message}
              {...register("evidenceNote")}
            />
          </>
        )}

        {step === 2 && (
          <>
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              inputMode="email"
              hint="This is how you'll sign in. We'll send a verification link here."
              error={errors.email?.message}
              {...register("email")}
            />
            <div className="space-y-3">
              <PasswordField
                label="Password"
                autoComplete="new-password"
                error={errors.password?.message}
                {...register("password")}
              />
              <PasswordStrength value={values.password} />
            </div>
            <PasswordField
              label="Confirm password"
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              {...register("confirmPassword")}
            />
          </>
        )}

        {step === 3 && (
          <>
            <dl className="divide-y rounded-xl bg-muted px-5 text-sm">
              {summary.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right font-medium break-all">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="space-y-1.5">
              <label className="flex gap-3 rounded-xl border bg-white p-4 text-sm leading-relaxed">
                <input
                  type="checkbox"
                  aria-invalid={errors.consent ? true : undefined}
                  aria-describedby={
                    errors.consent ? "consent-error" : undefined
                  }
                  className="mt-0.5 size-5 shrink-0 accent-primary"
                  {...register("consent")}
                />
                <span>
                  I have read the{" "}
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="font-medium text-primary underline underline-offset-4"
                  >
                    Privacy Notice
                  </Link>{" "}
                  and agree that Lyceum-Northwestern University may process my
                  personal and employment information to track graduate
                  outcomes, in line with the Data Privacy Act of 2012.
                </span>
              </label>
              {errors.consent && (
                <p id="consent-error" className="text-sm text-destructive">
                  {errors.consent.message}
                </p>
              )}
            </div>
          </>
        )}
      </div>

      <div className="mt-8 flex gap-3">
        {step > 0 && (
          <button
            type="button"
            onClick={back}
            disabled={busy}
            className={secondary}
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> Back
          </button>
        )}
        {step < last ? (
          <SubmitButton
            pending={busy}
            pendingLabel={
              step === 0
                ? "Finding your record…"
                : reviewRoute
                  ? "Uploading…"
                  : "Checking…"
            }
            className="flex-1"
          >
            Continue
          </SubmitButton>
        ) : (
          <SubmitButton
            pending={isSubmitting}
            pendingLabel={reviewRoute ? "Submitting…" : "Creating account…"}
            className="flex-1"
          >
            {reviewRoute ? "Submit for review" : "Create account"}
          </SubmitButton>
        )}
      </div>
    </form>
  );
}

import { CutHeadline } from "@/components/brand/CutHeadline";
import { Tag } from "@/components/brand/Tag";
import { ROLES, ROLE_INFO } from "@/lib/forms";
import { ai, conference, payment, windows } from "@/lib/settings";
import { getEbSession } from "@/lib/session";
import { saveAi, saveConference, savePayment, saveWindows } from "@/app/eb/actions";

const major = (minor: number) => (minor ? String(minor / 100) : "");

export default async function Settings() {
  const [me, conf, win, pay, cfg] = await Promise.all([
    getEbSession(), conference(), windows(), payment(), ai(),
  ]);
  const isSuper = me?.tier === "super";
  const delegateAccount = pay.accounts?.delegate ?? { bank: "", holder: "", account: "", iban: "", swift: "" };

  return (
    <>
      <CutHeadline lines={["SETTINGS"]} size="clamp(36px, 6vw, 60px)" />

      {/* ---------------------------------------------------- conference -- */}
      <Section title="the conference">
        <form action={saveConference} className="grid gap-4 sm:grid-cols-2">
          <Field name="name" label="name" defaultValue={conf.name} />
          <Field name="short" label="short name (rides in the cut)" defaultValue={conf.short} />
          <Field name="tagline" label="tagline" defaultValue={conf.tagline} />
          <Field name="edition" label="edition" defaultValue={conf.edition} />
          <Field name="dates" label="dates" defaultValue={conf.dates} placeholder="12–13 march 2027" />
          <Field name="venue" label="venue" defaultValue={conf.venue} />
          <Field name="city" label="city" defaultValue={conf.city} />
          <Field name="contactEmail" label="contact email" defaultValue={conf.contactEmail} />
          <Field name="instagram" label="instagram" defaultValue={conf.instagram} />
          <div className="sm:col-span-2">
            <Field
              name="voteUrl"
              label="the comeback vote lives here (full https:// address)"
              defaultValue={conf.voteUrl}
              placeholder="https://..."
            />
            <p className="t-system mt-2 text-xs text-white/45">
              set this and every &ldquo;vote&rdquo; button on the site goes straight to that site, and
              /vote here redirects to it. leave it empty to use the ballot built into this site instead.
            </p>
          </div>
          <div className="sm:col-span-2">
            <button className="btn btn-gold">save</button>
          </div>
        </form>
      </Section>

      {/* ------------------------------------------------------- windows -- */}
      <Section title="application windows">
        <form action={saveWindows} className="flex flex-col gap-4">
          {ROLES.map((r) => (
            <div key={r} className="grid items-end gap-3 border-b border-lilac/10 pb-4 sm:grid-cols-[150px_auto_1fr_1fr]">
              <span className="t-system text-sm">{ROLE_INFO[r].label}</span>
              <label className="flex items-center gap-2">
                <input type="checkbox" name={`${r}_enabled`} defaultChecked={win[r].enabled} className="size-5 accent-[#ffc646]" />
                <span className="t-label text-[10px] text-white/55">open</span>
              </label>
              <Field name={`${r}_open`} label="opens" type="datetime-local" defaultValue={toLocal(win[r].open)} />
              <Field name={`${r}_close`} label="closes" type="datetime-local" defaultValue={toLocal(win[r].close)} />
            </div>
          ))}
          <p className="t-system text-xs text-white/45">
            leave the dates empty for no bound. a form closes within 48 hours of its close time by showing
            &ldquo;closing soon&rdquo; first.
          </p>
          <button className="btn btn-gold self-start">save windows</button>
        </form>
      </Section>

      {/* ------------------------------------------------------- payment -- */}
      <Section title="payment and bank details">
        {!isSuper ? (
          <p className="t-system text-sm text-white/55">super-admins only.</p>
        ) : (
          <form action={savePayment} className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-3">
              <Tag tone="pink">empty until you fill it in</Tag>
              <p className="t-system text-xs text-white/55">
                while the account is blank, the payment screen tells people details are coming and does not ask
                them to transfer anything.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field name="currency" label="currency" defaultValue={pay.currency} />
              <Field name="reference" label="reference to quote" defaultValue={pay.reference} />
              <Field name="bank" label="bank" defaultValue={pay.bank} />
              <Field name="holder" label="account holder" defaultValue={pay.holder} />
              <Field name="account" label="account number" defaultValue={pay.account} />
              <Field name="iban" label="iban" defaultValue={pay.iban} />
              <Field name="swift" label="swift / bic" defaultValue={pay.swift} />
            </div>

            <div>
              <h3 className="t-label text-[11px] text-lilac">separate delegate deposit account</h3>
              <p className="t-system mt-1 text-xs text-white/45">
                optional. filled in here, delegates transfer their refundable deposit to this account instead of
                the one above. blank fields fall back to it.
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <Field name="d_bank" label="bank" defaultValue={delegateAccount.bank} />
                <Field name="d_holder" label="account holder" defaultValue={delegateAccount.holder} />
                <Field name="d_account" label="account number" defaultValue={delegateAccount.account} />
                <Field name="d_iban" label="iban" defaultValue={delegateAccount.iban} />
                <Field name="d_swift" label="swift / bic" defaultValue={delegateAccount.swift} />
              </div>
            </div>

            <div>
              <h3 className="t-label text-[11px] text-lilac">what each role pays</h3>
              <div className="mt-3 flex flex-col gap-3">
                {ROLES.map((r) => (
                  <div key={r} className="grid items-end gap-3 sm:grid-cols-[150px_140px_1fr]">
                    <span className="t-system text-sm">{ROLE_INFO[r].label}</span>
                    <Field name={`fee_${r}`} label="amount" defaultValue={major(pay.fees?.[r] ?? 0)} placeholder="0" />
                    <Field name={`note_${r}`} label="note under the amount" defaultValue={pay.feeNotes?.[r] ?? ""} />
                  </div>
                ))}
              </div>
              <p className="t-system mt-2 text-xs text-white/45">
                every role carries a fee, so 0 is not free — it shows as
                <span className="t-keepcase"> fee to be confirmed </span> until you set an amount.
                <span className="t-keepcase"> {"{fee}"} </span> inside a note is replaced by the amount.
                changing a fee updates everyone who has not been marked paid.
              </p>
            </div>

            <label className="flex flex-col gap-1">
              <span className="t-label text-[10px] text-white/45">instructions on the payment screen</span>
              <textarea name="instructions" rows={3} defaultValue={pay.instructions} className="field t-keepcase" />
            </label>

            <button className="btn btn-gold self-start">save payment</button>
          </form>
        )}
      </Section>

      {/* ------------------------------------------------------------ ai -- */}
      <Section title="automatic scoring">
        {!isSuper ? (
          <p className="t-system text-sm text-white/55">super-admins only.</p>
        ) : (
          <form action={saveAi} className="flex flex-col gap-5">
            <label className="flex items-center gap-3">
              <input type="checkbox" name="enabled" defaultChecked={cfg.enabled} className="size-5 accent-[#ffc646]" />
              <span className="t-system text-sm">score applications as they arrive</span>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field name="threshold" label="accept at or above" type="number" defaultValue={String(cfg.threshold)} />
              <Field name="model" label="model" defaultValue={cfg.model} placeholder="gemini-2.5-flash" />
            </div>
            <p className="t-system text-xs text-white/45">
              any model the configured provider serves. the provider itself lives in the deployment&rsquo;s
              environment, not here — changing the model is safe from this page.
            </p>

            <div>
              <span className="t-label text-[10px] text-white/45">auto-accept</span>
              <div className="mt-2 flex flex-wrap gap-4">
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="auto_delegate" defaultChecked={cfg.autoAcceptRoles.includes("delegate")} className="size-5 accent-[#ffc646]" />
                  <span className="t-system text-sm">{ROLE_INFO.delegate.label}</span>
                </label>
              </div>
              <p className="t-system mt-2 text-xs text-white/45">
                delegates only, and that is fixed in the code rather than left to this page. chairs, admins,
                volunteers, media and booths are a judgement about someone&rsquo;s part in running the
                conference, not an essay to be marked — they are recorded and wait for you in the queue.
              </p>
              <p className="t-system mt-2 text-xs text-white/45">
                a delegate below the threshold goes to the queue too. nobody is ever rejected automatically.
              </p>
            </div>

            <label className="flex items-center gap-3">
              <input type="checkbox" name="fairness" defaultChecked={cfg.firstTimerFairness} className="size-5 accent-[#ffc646]" />
              <span className="t-system text-sm">do not penalise first-timers for having no experience</span>
            </label>

            <div>
              <span className="t-label text-[10px] text-white/45">weights (out of 100)</span>
              <div className="mt-2 grid gap-3 sm:grid-cols-5">
                <Field name="w_motivation" label="motivation" type="number" defaultValue={String(cfg.weights.motivation)} />
                <Field name="w_committee" label="committee" type="number" defaultValue={String(cfg.weights.committeeReasoning)} />
                <Field name="w_situational" label="situational" type="number" defaultValue={String(cfg.weights.situational)} />
                <Field name="w_skills" label="skills" type="number" defaultValue={String(cfg.weights.skills)} />
                <Field name="w_experience" label="experience" type="number" defaultValue={String(cfg.weights.experience)} />
              </div>
            </div>

            <button className="btn btn-gold self-start">save scoring</button>
          </form>
        )}
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="panel mt-8 p-6">
      <h2 className="t-label mb-5 text-[12px] text-gold">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  name, label, defaultValue, type = "text", placeholder,
}: {
  name: string; label: string; defaultValue?: string; type?: string; placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="t-label text-[10px] text-white/45">{label}</span>
      <input name={name} type={type} defaultValue={defaultValue} placeholder={placeholder} className="field t-keepcase" />
    </label>
  );
}

/** datetime-local wants "YYYY-MM-DDTHH:mm" and chokes on an ISO string. */
function toLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

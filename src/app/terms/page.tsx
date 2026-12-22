import Link from "next/link";
import { CutHeadline } from "@/components/brand/CutHeadline";
import { Logo } from "@/components/brand/Logo";
import { SystemLine } from "@/components/brand/Tag";
import { conference } from "@/lib/settings";

export const metadata = {
  title: "Code of conduct — KASMUN REVIVED",
  description: "The terms and conditions every participant agrees to when applying to KASMUN REVIVED.",
};

/* The code of conduct, as the board wrote it.
 *
 * It lives here rather than inside the application form on purpose: pasting
 * two thousand words above a tick box means nobody reads them and the tick
 * means nothing. The form links here instead, the link opens in its own tab,
 * and a draft is not lost going to read it.
 *
 * Kept as data rather than markup so a section can be reworded without
 * touching the layout. A `points` entry is a bulleted list; `text` is a
 * paragraph; `sub` is a heading inside the article. */

type Block = { sub?: string; text?: string; points?: string[] };
type Article = { no: string; title: string; blocks: Block[] };

const PREAMBLE = [
  "KASMUN REVIVED is committed to creating an environment built upon inclusivity, respect, integrity, and professionalism for all delegates, chairs, admins, photographers, executive board members, and attendees. This Code of Conduct applies across all official conference spaces and activities.",
  "Every participant is expected to conduct themselves in a manner that reflects the values of the conference. Differences in stances or opinions are welcomed; however discrimination, disrespect, harassment, hate, or anything that violates the Code of Conduct will not be tolerated.",
  "By participating in this MUN, you agree to uphold the standards of the Code of Conduct and contribute respectfully to an environment where every participant feels welcomed, valued, and safe.",
];

const ARTICLES: Article[] = [
  {
    no: "I",
    title: "Official conference spaces & scope",
    blocks: [
      {
        text: "This Code of Conduct governs the conduct of all participants within official KASMUN REVIVED spaces and activities, including:",
        points: [
          "Committee rooms and formal debate spaces",
          "Opening and closing ceremonies",
          "Official conference venues and designated areas",
          "Official KASMUN REVIVED communication platforms and group chats",
          "Any other activity or space officially designated as part of the MUN",
        ],
      },
      { text: "This Code applies to all delegates, chairs, administrators, photographers, Executive Board members, and attendees." },
    ],
  },
  {
    no: "II",
    title: "Digital conduct & communication",
    blocks: [
      {
        sub: "2.1 Official communication channels",
        text: "All participants are expected to maintain professionalism within official KASMUN REVIVED communication channels.",
        points: [
          "Official groups must be used primarily for conference-related communication.",
          "Spam, excessive off-topic messages, and disruptive content are not permitted.",
          "Disrespectful, insulting, threatening, or aggressive language toward any participant is prohibited.",
          "Unnecessary or repeated tagging of chairs, administrators, or Executive Board members is not permitted.",
          "Participants must communicate with conference staff respectfully, including through private messages.",
          "Screenshots, private communications, or confidential information from official channels may not be shared without appropriate permission.",
          "The spread of false information, unverified claims, or rumors intended to harm participants or the MUN is prohibited.",
        ],
      },
    ],
  },
  {
    no: "III",
    title: "Ceremonies & formal events",
    blocks: [
      {
        sub: "3.1 Opening & closing ceremonies",
        text: "Participants are expected to maintain appropriate conduct throughout all official ceremonies.",
        points: [
          "Remain quiet and attentive during speeches, announcements, and official addresses.",
          "Avoid unnecessary phone use or other distracting behavior during formal proceedings.",
          "Follow seating arrangements and instructions provided by conference staff.",
          "Do not disrupt, interrupt, or interfere with speakers or proceedings.",
          "Participants are expected to remain until the conclusion of ceremonies unless permission to leave has been granted by conference staff.",
        ],
      },
    ],
  },
  {
    no: "IV",
    title: "Committee sessions & formal debate",
    blocks: [
      {
        sub: "4.1 Debate decorum",
        text: "Participants must respect the rules and procedures established for their committee.",
        points: [
          "Speak only when recognized by the chair.",
          "Do not interrupt another speaker.",
          "Follow the chair's instructions regarding debate procedure.",
          "Disputes regarding procedural decisions should be addressed respectfully and, where appropriate, outside of active debate.",
          "Participants must not deliberately disrupt committee proceedings.",
          "Chairs are responsible for maintaining order and regulating formal debate within their committees.",
        ],
      },
      {
        sub: "4.2 Language & tone",
        text: "Debate should remain focused on ideas, policies, positions, and substantive discussion.",
        points: [
          "Personal attacks are prohibited.",
          "Insults, mockery, and degrading remarks toward other participants are prohibited.",
          "Profanity or vulgar language is not appropriate during formal debate.",
          "Sarcasm or dismissive language intended to undermine another participant is prohibited.",
          "Participants must not make discriminatory or disrespectful remarks concerning another person's identity, background, culture, religion, nationality, or personal characteristics.",
          "Disagreement is encouraged when expressed respectfully and constructively.",
        ],
      },
      {
        sub: "4.3 Academic integrity",
        text: "All participants are expected to maintain academic integrity.",
        points: [
          "Plagiarism is prohibited.",
          "Submitted work must be original unless otherwise permitted by the conference.",
          "Sources and borrowed ideas should be appropriately acknowledged where required.",
          "Participants may not misrepresent another person's work as their own.",
          "Unauthorized collaboration on individual submissions or other assessed work is prohibited where applicable.",
          "Participants may use AI for purposes such as general research or understanding concepts only where doing so does not replace their own preparation, reasoning, or original work.",
        ],
      },
      {
        sub: "4.4 Media & privacy",
        points: [
          "Participants may not record committee sessions without permission from the appropriate conference authority.",
          "Photography or videography must not interfere with committee proceedings.",
          "Private or confidential information about another participant must not be recorded, distributed, or shared without appropriate consent.",
        ],
      },
    ],
  },
  {
    no: "V",
    title: "Interpersonal conduct & respect",
    blocks: [
      {
        sub: "5.1 Respect for participants",
        text: "All participants are expected to treat one another with dignity and respect.",
        points: [
          "Harassment, bullying, intimidation, and targeted humiliation are prohibited.",
          "Insults, name-calling, and degrading language are prohibited.",
          "Participants must respect reasonable personal boundaries.",
          "Deliberate exclusion, hostility, or discriminatory behavior toward another participant is prohibited.",
          "Mocking another person's accent, pronunciation, appearance, background, or abilities is prohibited.",
        ],
      },
      {
        sub: "5.2 Harassment & inappropriate conduct",
        text: "Harassment of any kind is not tolerated at KASMUN REVIVED. This includes, but is not limited to:",
        points: [
          "Unwanted or inappropriate comments or advances",
          "Threats or intimidation",
          "Persistent unwanted contact after a person has established a boundary",
          "Discriminatory or hateful remarks",
          "Deliberate behavior intended to make another participant feel unsafe, humiliated, or unwelcome",
          "Repeated conduct that creates a hostile or uncomfortable environment",
        ],
      },
      { text: "Reports of serious harassment may be escalated directly to the Executive Board for review and appropriate action." },
      {
        sub: "5.3 Retaliation",
        text: "Retaliation against a participant who reports a concern or participates in an investigation is prohibited.",
      },
    ],
  },
  {
    no: "VI",
    title: "Informal settings & breaks",
    blocks: [
      {
        text: "The standards of this Code of Conduct continue to apply during breaks and informal conference activities.",
        points: [
          "Disagreements should not escalate into hostile or threatening behavior.",
          "Participants must respect designated quiet areas and other committees.",
          "Noise should be kept at a reasonable level.",
          "Jokes or humor must not be used to humiliate, target, or degrade another participant.",
          "Physical intimidation or aggressive behavior is prohibited.",
          "Participants should resolve interpersonal conflicts respectfully or seek assistance from a chair, administrator, or Executive Board member.",
        ],
      },
    ],
  },
  {
    no: "VII",
    title: "Interaction with conference leadership",
    blocks: [
      {
        sub: "7.1 Chairs, administrators & Executive Board",
        points: [
          "Participants must communicate with chairs, administrators, and Executive Board members respectfully.",
          "Conference staff instructions must be followed during official activities.",
          "Participants may respectfully question or raise concerns regarding decisions.",
          "Publicly disrupting proceedings or aggressively undermining conference staff is prohibited.",
          "Concerns regarding a decision should be raised through the appropriate channels.",
          "Participants must not encourage others to deliberately disregard conference rules or instructions.",
        ],
      },
      {
        sub: "7.2 Attendance, registration & credentials",
        points: [
          "Participants are expected to arrive on time for registered sessions and activities.",
          "Participants should notify the appropriate conference staff if they will be absent.",
          "Official conference badges or lanyards must be worn and visible at all times within the venue.",
          "Participants may not enter restricted areas without authorization.",
          "Participants must follow venue and conference attendance procedures and may not leave the venue premises during conference hours without explicit authorization from conference staff and guardian sign-off where applicable.",
        ],
      },
    ],
  },
  {
    no: "VIII",
    title: "General conduct & safety",
    blocks: [
      {
        sub: "8.1 Physical conduct & emergencies",
        points: [
          "Physical violence, threats of violence, or aggressive physical contact are strictly prohibited.",
          "Blocking, pushing, or physically intimidating another participant is prohibited.",
          "Deliberate damage to conference or venue property is prohibited.",
          "Participants must follow all safety instructions provided by venue staff and conference leadership.",
          "Conduct that creates a serious safety risk for others is prohibited.",
          "In the event of a medical emergency, injury, or urgent health concern, participants must immediately notify an administrator or Executive Board member.",
        ],
      },
      {
        sub: "8.2 Prohibited substances",
        points: [
          "Participants must comply with all applicable laws and venue regulations concerning prohibited substances.",
          "The possession, distribution, or use of illegal substances within official conference spaces is prohibited.",
        ],
      },
      {
        sub: "8.3 Personal belongings",
        text: "Participants are responsible for their own personal property. KASMUN REVIVED and the host venue are not responsible for lost, stolen, or unattended items.",
      },
      {
        sub: "8.4 General misconduct",
        text: "Participants must not:",
        points: [
          "Deliberately disrupt conference proceedings.",
          "Sabotage or interfere with another participant's participation.",
          "Coerce or pressure another participant into violating the Code of Conduct.",
          "Deliberately misuse conference resources or systems.",
          "Encourage others to violate conference rules.",
          "Engage in conduct that substantially undermines the safety, dignity, or integrity of the MUN.",
        ],
      },
    ],
  },
  {
    no: "IX",
    title: "Enforcement & consequences",
    blocks: [
      {
        sub: "9.1 Violations",
        text: "KASMUN REVIVED may consider the nature, severity, frequency, and circumstances of a violation when determining an appropriate response. Possible measures include:",
        points: [
          "Verbal warning",
          "Written warning",
          "Removal from a session or activity",
          "Loss of eligibility for certain conference awards or privileges",
          "Removal from the MUN",
          "Further action where required by applicable policies or law",
        ],
      },
      { text: "Serious violations may result in immediate removal from the conference." },
      {
        sub: "9.2 Removal from the conference",
        text: "Participants removed from the MUN due to a violation of this Code of Conduct may not be entitled to a refund of registration fees, subject to the MUN's registration and refund policies.",
      },
      {
        sub: "9.3 Appeals",
        text: "A participant who believes that a disciplinary decision was made unfairly may submit a written appeal to the Executive Board through the designated conference channel. The Executive Board may review relevant information and determine whether the decision or consequence should be maintained, modified, or reconsidered.",
      },
    ],
  },
  {
    no: "X",
    title: "Reporting violations",
    blocks: [
      {
        sub: "10.1 How to report",
        text: "Participants are encouraged to report concerns or violations directly to a supervisor or administrator, a member of the Executive Board, or the Secretariat desk. When possible, reports should include:",
        points: [
          "What happened",
          "Who was involved",
          "When and where it occurred",
          "Any relevant evidence or witnesses",
        ],
      },
      { text: "Participants should report concerns as soon as reasonably possible." },
      {
        sub: "10.2 Confidentiality",
        text: "KASMUN REVIVED will handle reports with appropriate discretion and will limit the sharing of information to those who need it for the purpose of addressing the concern. Complete confidentiality cannot always be guaranteed, particularly where disclosure is necessary to protect participant safety or conduct an appropriate investigation.",
      },
    ],
  },
  {
    no: "XI",
    title: "Venue regulations, cultural norms & dress code",
    blocks: [
      {
        sub: "11.1 Compliance with venue and conference regulations",
        text: "All participants must follow the regulations of the host school and venue, as well as the cultural and religious norms observed at all official conference spaces and activities.",
      },
      {
        sub: "11.2 Interaction between participants",
        points: [
          "Interaction between participants of different genders is permitted only where it is necessary for the conference, such as formal debate, committee work, and official activities.",
          "During breaks, meals, ceremonies, and other informal periods, participants are expected to remain in same-gender groups and must not mix freely or hold social conversations with participants of the opposite gender.",
          "Participants must follow seating arrangements, designated areas, and gender-specific arrangements set by conference staff or venue management.",
          "Physical contact between participants of different genders is not permitted.",
          "Participants must respect the boundaries of others and must not pressure anyone into interaction they are uncomfortable with.",
        ],
      },
      {
        sub: "11.3 Dress code",
        text: "All participants must follow the conference dress code and venue regulations:",
        points: [
          "Female participants: a dark abaya and hijab. This is mandatory for every female participant, in every role, throughout the conference. There is no alternative.",
          "Male participants: a thobe or a suit.",
          "Male administrators and volunteers: a white thobe. This is mandatory for these two roles and a suit is not an alternative, so that the people running the conference can be identified on sight by participants and by venue staff.",
          "Female administrators and volunteers wear the dark abaya required above. The white thobe requirement does not apply to them.",
          "Clothing must be clean, appropriately fitted, and not transparent. It must not carry offensive slogans, logos, or imagery.",
          "This dress code applies to all participants, including delegates, chairs, admins, photographers, and Executive Board members.",
        ],
      },
    ],
  },
  {
    no: "XII",
    title: "Fees & refunds",
    blocks: [
      {
        sub: "12.1 Fees are not refunded",
        text: "All fees paid to KASMUN REVIVED are non-refundable.",
        points: [
          "A payment, once made, is not returned in whole or in part.",
          "This includes withdrawal after acceptance, failure to attend, late arrival, early departure, and removal from the conference under Article IX.",
          "A fee is a fee and not a deposit. It is not held against attendance and it is not returned afterwards.",
          "A paid place may not be transferred to another person without the written approval of the Executive Board.",
        ],
      },
      {
        sub: "12.2 Cancellation by the conference",
        text: "Should KASMUN REVIVED cancel the conference in its entirety before it begins, the Executive Board will state publicly how paid fees are to be handled. No other circumstance gives rise to a refund.",
      },
    ],
  },
];

const CLOSING = [
  "KASMUN REVIVED is committed to providing an environment where participants can engage in meaningful discussion, develop their skills, and contribute to a respectful and welcoming conference community.",
  "Every participant shares responsibility for upholding the standards established in this Code of Conduct. Disagreement and debate are an essential part of the MUN; disrespect, harassment, discrimination, and conduct that compromises the safety or integrity of the conference are not.",
  "By participating in KASMUN REVIVED, you acknowledge that you have read, understood, and agree to comply with this Code of Conduct.",
  "The Executive Board reserves the right to interpret and enforce this Code of Conduct in a manner that supports the safety, dignity, and integrity of the MUN.",
];

export default async function Terms() {
  const conf = await conference();

  return (
    <main id="main" className="relative min-h-dvh px-5 py-8 sm:px-10 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/" aria-label={`${conf.name} home`}>
          <Logo width={200} />
        </Link>
        <Link href="/apply" className="btn btn-ghost">apply</Link>
      </header>

      <div className="mx-auto mt-[5vh] max-w-3xl pb-20">
        <CutHeadline lines={["CODE OF", "CONDUCT"]} size="clamp(34px, 9vw, 72px)" />

        <SystemLine className="mt-5 max-w-xl">
          the terms and conditions you agree to when you apply
        </SystemLine>

        <section className="mt-10 flex flex-col gap-4">
          {PREAMBLE.map((para) => (
            <p key={para.slice(0, 24)} className="t-system t-keepcase text-sm leading-relaxed text-white/75">
              {para}
            </p>
          ))}
        </section>

        {ARTICLES.map((a) => (
          <article key={a.no} className="mt-12">
            <div className="flex items-baseline gap-3">
              <span className="t-label text-[11px] text-gold">{a.no}</span>
              <h2 className="t-label text-[13px]">{a.title}</h2>
            </div>
            <div className="mt-3 h-px w-full bg-lilac/20" />

            {a.blocks.map((b, i) => (
              <div key={i} className="mt-5">
                {b.sub && <h3 className="t-system text-sm text-lilac">{b.sub}</h3>}
                {b.text && (
                  <p className="t-system t-keepcase mt-2 text-sm leading-relaxed text-white/75">{b.text}</p>
                )}
                {b.points && (
                  <ul className="mt-3 flex flex-col gap-2">
                    {b.points.map((pt) => (
                      <li key={pt.slice(0, 24)} className="flex gap-3">
                        <span className="mt-[9px] h-1.5 w-1.5 shrink-0 bg-pink" aria-hidden="true" />
                        <span className="t-system t-keepcase text-sm leading-relaxed text-white/70">{pt}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </article>
        ))}

        <article className="mt-12">
          <div className="flex items-baseline gap-3">
            <span className="t-label text-[11px] text-gold">XII</span>
            <h2 className="t-label text-[13px]">Final statement</h2>
          </div>
          <div className="mt-3 h-px w-full bg-lilac/20" />
          <div className="mt-5 flex flex-col gap-4">
            {CLOSING.map((para) => (
              <p key={para.slice(0, 24)} className="t-system t-keepcase text-sm leading-relaxed text-white/75">
                {para}
              </p>
            ))}
          </div>
        </article>

        {conf.contactEmail && (
          <p className="t-system mt-10 text-sm text-white/55">
            reports and appeals: <span className="t-keepcase text-gold">{conf.contactEmail}</span>
          </p>
        )}

        <div className="mt-12 flex flex-wrap gap-4 border-t border-lilac/20 pt-8">
          <Link href="/apply" className="btn btn-gold">apply now</Link>
          <Link href="/" className="btn btn-ghost">home</Link>
        </div>
      </div>
    </main>
  );
}

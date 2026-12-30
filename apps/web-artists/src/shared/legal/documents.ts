/**
 * Legal texts, converted from `apps/docs/docs/legal/`. The operator details are filled in;
 * a document with `draft: true` is still pending legal review and keeps its remaining
 * [[PLACEHOLDERS]], a draft banner and a noindex robots tag. Inline markup is limited to
 * **bold** and `[label](slug)` links to a sibling document.
 */

export const LEGAL_SLUGS = [
  'terms',
  'privacy',
  'community',
  'complaints',
  'copyright',
  'artist-agreement',
] as const

/** The slug of one legal document; also its URL segment. */
export type LegalSlug = (typeof LEGAL_SLUGS)[number]

/** A table whose cells use the same inline markup as paragraphs. */
type LegalTable = { header: string[]; rows: string[][] }

/** One block of a section. */
export type LegalBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'note'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | ({ kind: 'table' } & LegalTable)

/** A headed run of blocks; the lead-in before the first heading has no heading. */
type LegalSection = { heading: string | null; blocks: LegalBlock[] }

/** One legal document. */
export type LegalDocument = {
  slug: LegalSlug
  title: string
  /** Still pending legal review: shown with a draft banner and kept out of search. */
  draft: boolean
  sections: LegalSection[]
}

export const LEGAL_DOCUMENTS: readonly LegalDocument[] = [
  {
    slug: 'terms',
    title: 'Terms of Use',
    draft: false,
    sections: [
      {
        heading: null,
        blocks: [
          {
            kind: 'paragraph',
            text: '**Effective date:** 1 October 2026',
          },
          {
            kind: 'paragraph',
            text: 'These Terms of Use ("Terms") govern your use of Bitrate, a music streaming and publishing service operated by Vladyslav Tesliuk, Warsaw, Poland, a private individual ("Bitrate", "we", "us"). Contact: tesluakevlad@gmail.com.',
          },
        ],
      },
      {
        heading: '1. Acceptance and eligibility',
        blocks: [
          {
            kind: 'paragraph',
            text: '1.1 By creating an account or using Bitrate you agree to these Terms and the [Community Guidelines](community), and you confirm that you have read the [Privacy Policy](privacy).',
          },
          {
            kind: 'paragraph',
            text: '1.2 You must be **at least 16 years old**. If you are younger you may not create an account or use the service.',
          },
          {
            kind: 'paragraph',
            text: '1.3 If you use Bitrate on behalf of an organisation, you confirm you may bind it to these Terms.',
          },
        ],
      },
      {
        heading: '2. Your account',
        blocks: [
          {
            kind: 'paragraph',
            text: '2.1 Provide accurate information and keep your credentials secure. You are responsible for activity on your account.',
          },
          {
            kind: 'paragraph',
            text: '2.2 Tell us promptly at tesluakevlad@gmail.com if you suspect unauthorised access.',
          },
          {
            kind: 'paragraph',
            text: '2.3 We may limit or lock an account after repeated failed sign-in attempts to protect it.',
          },
        ],
      },
      {
        heading: '3. The service',
        blocks: [
          {
            kind: 'paragraph',
            text: '3.1 Listeners may stream music, build playlists, follow artists and use related features.',
          },
          {
            kind: 'paragraph',
            text: '3.2 Artists may upload and publish their own recordings under the [Artist Agreement](artist-agreement).',
          },
          {
            kind: 'paragraph',
            text: '3.3 We may change, suspend or discontinue features. Where a change materially affects you we will give reasonable notice.',
          },
        ],
      },
      {
        heading: '4. Acceptable use',
        blocks: [
          {
            kind: 'paragraph',
            text: 'You must follow the [Community Guidelines](community). In particular you must not:',
          },
          {
            kind: 'list',
            ordered: false,
            items: [
              "infringe another person's copyright or other rights;",
              'attempt to bypass access controls, scrape the service at scale, or interfere with its operation;',
              'use the service to harass others or to distribute unlawful content;',
              'use automated means to inflate plays, likes or follows.',
            ],
          },
        ],
      },
      {
        heading: '5. Content and licences',
        blocks: [
          {
            kind: 'paragraph',
            text: '5.1 You keep ownership of content you upload ("Your Content").',
          },
          {
            kind: 'paragraph',
            text: '5.2 You grant Bitrate a non-exclusive, worldwide, royalty-free licence to host, store, transcode, reproduce and stream Your Content solely to operate the service for you and its users. This licence ends when you remove Your Content, subject to reasonable backup and legal-retention periods.',
          },
          {
            kind: 'paragraph',
            text: '5.3 You confirm that you hold, or have licensed, all rights needed to upload Your Content and to grant the licence in 5.2. Bitrate is a hosting service, not a record label, and takes no ownership of your recordings.',
          },
        ],
      },
      {
        heading: '6. Copyright complaints',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Report suspected infringement through the process in [Copyright and notice-and-action](copyright). We apply a repeat-infringer policy: accounts that repeatedly upload infringing content may be terminated.',
          },
        ],
      },
      {
        heading: '7. Suspension and termination',
        blocks: [
          {
            kind: 'paragraph',
            text: '7.1 You may stop using Bitrate and delete your account at any time: artists under Settings in the artist portal, listeners by writing to tesluakevlad@gmail.com from the address on their account, as described in the [Privacy Policy](privacy).',
          },
          {
            kind: 'paragraph',
            text: '7.2 We may suspend or terminate an account that breaches these Terms or the law. Where required we will state the reasons and describe how to contest the decision.',
          },
        ],
      },
      {
        heading: '8. Disclaimers and liability',
        blocks: [
          {
            kind: 'paragraph',
            text: '8.1 The service is provided "as is" to the extent permitted by law. Mandatory consumer rights under EU and Polish law are not affected.',
          },
          {
            kind: 'paragraph',
            text: '8.2 Nothing in these Terms limits or excludes our liability where the law does not allow it, including liability for damage caused intentionally or through gross negligence, for death or personal injury, or your statutory rights as a consumer. Within those limits, and because Bitrate is provided to listeners free of charge, we are not liable for indirect or unforeseeable loss, or for loss caused by events outside our reasonable control.',
          },
        ],
      },
      {
        heading: '9. Changes to these Terms',
        blocks: [
          {
            kind: 'paragraph',
            text: 'We may update these Terms. We will tell you about material changes before they take effect. Continuing to use Bitrate after the effective date means you accept the new version.',
          },
        ],
      },
      {
        heading: '10. Governing law and disputes',
        blocks: [
          {
            kind: 'paragraph',
            text: 'These Terms are governed by the law of Poland. Disputes are decided by the competent courts in Poland. If you are a consumer, the mandatory consumer-protection rules of your country of residence continue to apply and you may also bring a claim before the courts of that country.',
          },
        ],
      },
      {
        heading: '11. Contact',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Vladyslav Tesliuk, Warsaw, Poland — tesluakevlad@gmail.com.',
          },
        ],
      },
    ],
  },
  {
    slug: 'privacy',
    title: 'Privacy Policy',
    draft: false,
    sections: [
      {
        heading: null,
        blocks: [
          {
            kind: 'paragraph',
            text: '**Effective date:** 30 December 2026. **Last updated:** 30 December 2026.',
          },
          {
            kind: 'paragraph',
            text: 'This policy explains what personal data Bitrate collects when you use the listener app at bitrate.me and the artist portal at artists.bitrate.me, why we collect it, who we share it with, how long we keep it and what rights you have.',
          },
        ],
      },
      {
        heading: '1. Who is responsible',
        blocks: [
          {
            kind: 'paragraph',
            text: 'The controller of your personal data is Vladyslav Tesliuk, Warsaw, Poland, a private individual ("Bitrate", "we"). Contact for privacy matters: tesluakevlad@gmail.com. We have not appointed a data protection officer because the GDPR does not require one for a service of this size and kind (Art. 37); please send every privacy question to the address above.',
          },
        ],
      },
      {
        heading: '2. Who this applies to',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Bitrate is for people aged **16 or over**. We do not knowingly collect data from younger children; contact us if you believe a child has registered so we can delete the account.',
          },
        ],
      },
      {
        heading: '3. What we collect, why, and on what legal basis',
        blocks: [
          {
            kind: 'table',
            header: ['Data', 'Purpose', 'Legal basis (GDPR Art. 6)'],
            rows: [
              [
                'Email, username, password hash, avatar, profile description, interface language',
                'Create and run your account, send service emails (verification, password reset)',
                'Contract (6(1)(b))',
              ],
              [
                'Two-factor secret (if you enable 2FA), sessions and device records',
                'Secure sign-in, keep you signed in, show your devices',
                'Contract; legitimate interest in security (6(1)(f))',
              ],
              [
                'Sign-in identity from Google or Facebook (provider account id, email, name)',
                'Sign in with a social account (see section 4)',
                'Contract',
              ],
              [
                'Playlists, likes, follows, notifications',
                'Provide the features you use',
                'Contract',
              ],
              [
                'Listening history, search history, player state',
                'Provide recents, queue and recommendations-related features',
                'Contract; legitimate interest in improving the service',
              ],
              [
                'Content you upload (audio, covers, titles, metadata), if you are an artist',
                'Host and stream your releases',
                'Contract',
              ],
              [
                'IP address and request details, recorded for write operations in an audit log',
                'Security, abuse prevention and accountability',
                'Legitimate interest (6(1)(f))',
              ],
              [
                'Error reports, performance traces and, for a sample of sessions, session recordings (Sentry)',
                'Find and fix bugs',
                'Legitimate interest in keeping the service working (6(1)(f)); see section 5',
              ],
              [
                'Reports you file, and reports filed about you',
                'Moderation and legal compliance',
                'Legal obligation (6(1)(c)); legitimate interest',
              ],
              [
                'Records of the Terms of Use and Community Guidelines version you accepted, the Privacy Policy version shown to you, and when',
                'Prove consent and contractual acceptance',
                'Legal obligation; legitimate interest',
              ],
              [
                'Support conversations: the messages you send to the support assistant or our team on the website or in Telegram, the channel and your Telegram chat id, your language, and, if you are signed in on the website, the link to your account',
                'Answer your support questions, and hand them to a person when the assistant cannot help (section 11)',
                'Legitimate interest in helping users (6(1)(f)); contract (6(1)(b)) when the question is about your account',
              ],
              [
                'AI promotion, if you are an artist and it is enabled for you: the promotion profile you fill in (goal, channels, weekly hours, audience countries and description, words and example posts that describe how you write, and whether you write about yourself in the feminine, masculine or neutral form), the plans and post drafts generated for your releases and your edits to them, and a record of each AI request (task, model, tokens, cost, outcome)',
                "Write promotion plans and posts for your releases, and keep AI costs within your plan's limit (section 11)",
                'Contract (6(1)(b))',
              ],
            ],
          },
          {
            kind: 'paragraph',
            text: 'Where we rely on legitimate interest you may object (section 9).',
          },
        ],
      },
      {
        heading: '4. Data we receive from Google',
        blocks: [
          {
            kind: 'paragraph',
            text: 'If you choose **Sign in with Google**, Bitrate asks Google only for the basic sign-in scopes **openid**, **email** and **profile**. From Google we receive your Google account id, your email address, whether Google has verified that address, and your name. We do not request access to Gmail, Google Drive, Contacts, Calendar, YouTube or any other Google data.',
          },
          {
            kind: 'paragraph',
            text: 'We use this data only to create your Bitrate account or find your existing one, to sign you in, and to contact you about your account. Your name is used to suggest your initial username. The Google token is used once, right after you sign in, to read the details above, and is then discarded: we do not store Google access or refresh tokens.',
          },
          {
            kind: 'paragraph',
            text: 'We do not sell data received from Google, do not use it for advertising, do not use it to train artificial-intelligence or machine-learning models, and do not let people read it except where you ask us to, for security purposes, or where the law requires it. We transfer it only to the providers in section 6 that we need to run the service, or where the law requires it.',
          },
          {
            kind: 'paragraph',
            text: "Bitrate's use and transfer to any other app of information received from Google APIs will adhere to the Google API Services User Data Policy (https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements.",
          },
          {
            kind: 'paragraph',
            text: "You can revoke Bitrate's access to your Google account at any time at https://myaccount.google.com/permissions. To have the data we received from Google deleted, delete your account or write to us (section 9).",
          },
        ],
      },
      {
        heading: '5. Cookies and similar technologies',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Bitrate sets cookies that are **strictly necessary** to sign you in and keep your session secure: your session tokens, a short-lived token while you complete two-factor sign-in, and two short-lived cookies during social sign-in (one protects the sign-in from forgery, the other remembers that you accepted these documents while you are at the provider). They do not require consent. We do not use advertising or analytics cookies.',
          },
          {
            kind: 'paragraph',
            text: 'In the listener web app and the artists portal, our error-monitoring tool (Sentry) records error details and, for about one in ten sessions and for every session in which an error occurs, a session replay of how the interface was used. Replays mask all text and everything you type, and block images and media, so they show the layout of the page, clicks and navigation, not what you read or enter. We use replays only to find and fix bugs, on the basis of our legitimate interest in a working service. You can object at any time by writing to us (section 9).',
          },
          {
            kind: 'paragraph',
            text: "While you use the support chat on the website, your browser keeps the conversation's id and a guest access token in session storage, so reloading the page finds the chat again. They are strictly necessary for the chat you opened and are deleted when you close the tab.",
          },
        ],
      },
      {
        heading: '6. Who receives your data',
        blocks: [
          {
            kind: 'paragraph',
            text: 'We use service providers (processors) under data processing agreements:',
          },
          {
            kind: 'table',
            header: [
              'Provider',
              'What reaches it',
              'Location / transfer safeguard',
            ],
            rows: [
              [
                'netcup GmbH (hosting)',
                'All data processed by the service, including the database and uploaded files, which we store on our own server',
                'Servers in Vienna, Austria (EU)',
              ],
              [
                'Cloudflare, Inc. (DNS, network delivery and protection)',
                'Every request to Bitrate, including your IP address',
                'Global network; USA, EU–US Data Privacy Framework',
              ],
              [
                'Functional Software, Inc. (Sentry)',
                'Errors, traces, session replays',
                'Data stored in the EU (Germany); Standard Contractual Clauses for access from the USA',
              ],
              [
                'Resend, Inc. (email delivery)',
                'Your email address and the content of service emails',
                'USA, Standard Contractual Clauses',
              ],
              [
                'Google LLC (if you use Google sign-in)',
                'Sign-in identity',
                'USA, EU–US Data Privacy Framework',
              ],
              [
                'Meta Platforms Ireland Ltd (if you use Facebook sign-in)',
                'Sign-in identity',
                'Ireland (EU); Meta Platforms, Inc. under the EU–US Data Privacy Framework',
              ],
              [
                'Anthropic, PBC (support assistant)',
                'The messages you send to the support assistant and the help-centre text found for them, to write an answer',
                'USA, Standard Contractual Clauses',
              ],
              [
                'OpenAI, L.L.C. (help-centre search)',
                'Help-centre articles and the support message used to search them',
                'USA, Standard Contractual Clauses',
              ],
              [
                'Anthropic, PBC (AI promotion for artists)',
                'Your artist name and profile description, your promotion profile, the details of the release being promoted (title, type, release date, track titles, genres, countries) and the posts to translate or check. Text you write with contact details in it is refused, so they are never sent',
                'USA, Standard Contractual Clauses',
              ],
            ],
          },
          {
            kind: 'paragraph',
            text: 'Anthropic and OpenAI process support and promotion data only to provide their service to us and may not use it to train their models.',
          },
          {
            kind: 'paragraph',
            text: 'If you write to Bitrate in Telegram, Telegram carries the messages between you and us under its own privacy policy: you chose that channel, and Telegram is not our processor. We receive your chat id, your language and the messages you send.',
          },
          {
            kind: 'paragraph',
            text: 'We do not sell personal data. Other users see the profile information, playlists and public activity you choose to make public in the product. We may disclose data when required by law or to protect rights.',
          },
        ],
      },
      {
        heading: '7. Transfers outside the EEA',
        blocks: [
          {
            kind: 'paragraph',
            text: "Our database and file storage stay in the EU. Some providers in section 6 are based in the USA. Where the provider is certified under the EU–US Data Privacy Framework we rely on the European Commission's adequacy decision for it (GDPR Art. 45); otherwise we rely on the Standard Contractual Clauses adopted by the Commission (Art. 46(2)(c)).",
          },
        ],
      },
      {
        heading: '8. How long we keep data',
        blocks: [
          {
            kind: 'list',
            ordered: false,
            items: [
              '**Account data:** while your account exists, and deleted within 30 days after you delete it, except records we must keep for legal reasons.',
              '**Listening and search history:** while your account exists. You can clear your listening history at any time.',
              '**Audit logs, including IP addresses:** 12 months.',
              '**Moderation records and reports:** 3 years after the case is closed.',
              '**Support conversations:** 90 days after the last message, or sooner when a conversation linked to your account is deleted with the account.',
              '**AI promotion data:** while your artist account exists, and deleted with it.',
              '**Records of the document versions you accepted:** while your account exists and for 3 years after, to prove acceptance.',
            ],
          },
        ],
      },
      {
        heading: '9. Your rights',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Under GDPR you have the right to: access your data (Art. 15), correct it (16), have it erased (17), restrict processing (18), receive it in a portable format (20), object to processing based on legitimate interest (21), and withdraw consent at any time where processing is based on consent. Contact tesluakevlad@gmail.com. We aim to respond within one month.',
          },
          {
            kind: 'paragraph',
            text: 'You can change your profile, clear your listening history and delete your account in the app, and artists can delete their account in the artist portal. Other requests, including a copy of your data, are handled by email: write to us from the address on your account so we can confirm it is you.',
          },
          {
            kind: 'paragraph',
            text: '**How to delete your data.** Artists can delete their account under Settings in the artist portal. Listeners can delete theirs under Settings, Account, or email tesluakevlad@gmail.com from the address on their Bitrate account with the subject "Delete my account". We then delete the account and the data linked to it, including the sign-in identity received from Google or Facebook, within 30 days. Until then you can keep an account you deleted yourself by logging in again. To also remove Bitrate from your Facebook account, open Facebook Settings, then Apps and websites (https://www.facebook.com/settings?tab=applications), choose Bitrate and remove it; for Google, use https://myaccount.google.com/permissions.',
          },
          {
            kind: 'paragraph',
            text: 'You also have the right to lodge a complaint with the Polish supervisory authority, the President of the Personal Data Protection Office (**UODO**), ul. Stawki 2, 00-193 Warsaw, https://uodo.gov.pl, or with the authority in your own EU country.',
          },
        ],
      },
      {
        heading: '10. Security',
        blocks: [
          {
            kind: 'paragraph',
            text: 'We use technical and organisational measures including hashed passwords, optional two-factor authentication, encrypted connections, access controls and account lockout after repeated failed sign-ins. No system is perfectly secure; we handle personal-data breaches as required by GDPR Art. 33–34.',
          },
        ],
      },
      {
        heading: '11. Automated decisions',
        blocks: [
          {
            kind: 'paragraph',
            text: 'We do not make decisions that produce legal effects on you based solely on automated processing.',
          },
          {
            kind: 'paragraph',
            text: 'Answers from the support assistant are written automatically by an AI model. They are information only: they have no legal effect on you, can be wrong, and never change your account. You can ask for a person at any time, and the assistant hands the conversation to our team when it cannot help.',
          },
          {
            kind: 'paragraph',
            text: 'Promotion plans and posts for artists are written automatically by an AI model. They are suggestions only: they have no legal effect on you, can be wrong, and you decide what to use, edit or publish.',
          },
        ],
      },
      {
        heading: '12. Changes',
        blocks: [
          {
            kind: 'paragraph',
            text: 'We will tell you about material changes before they take effect and record the version you accept. The date at the top of this page shows when it was last updated.',
          },
        ],
      },
    ],
  },
  {
    slug: 'community',
    title: 'Community Guidelines',
    draft: true,
    sections: [
      {
        heading: null,
        blocks: [
          {
            kind: 'paragraph',
            text: '**Effective date:** 1 October 2026',
          },
          {
            kind: 'paragraph',
            text: 'Bitrate is a place for music and the people who make and enjoy it. These guidelines explain what is and is not allowed. They form part of the [Terms of Use](terms).',
          },
        ],
      },
      {
        heading: 'What we expect',
        blocks: [
          {
            kind: 'list',
            ordered: false,
            items: [
              'Upload only music and audio you have the right to share.',
              'Be honest about who you are and what you publish: no impersonation, no misleading titles or artwork.',
              'Mark explicit content correctly.',
              'Treat other people with respect.',
            ],
          },
        ],
      },
      {
        heading: 'What is not allowed',
        blocks: [
          {
            kind: 'list',
            ordered: false,
            items: [
              '**Infringing content.** Uploads that you do not have the rights to. See [Copyright and notice-and-action](copyright).',
              '**Illegal content.** Anything unlawful where we operate, including content that sexually exploits minors, incites violence or terrorism, or is otherwise illegal under EU or Polish law.',
              '**Hate and harassment.** Content that attacks people for protected characteristics, targeted harassment, threats or doxxing.',
              '**Deception.** Fake accounts, spam, artificial plays, likes or follows, and phishing or malware.',
              '**Interference.** Attempts to disrupt, scrape or reverse-engineer the service beyond what the law allows.',
            ],
          },
        ],
      },
      {
        heading: 'Reporting',
        blocks: [
          {
            kind: 'paragraph',
            text: 'You can report content or accounts by email to tesluakevlad@gmail.com; see [Complaints and reports](complaints) for what to include. Playlists can also be reported from the report option in the app. Reports of alleged copyright infringement should follow the dedicated process.',
          },
        ],
      },
      {
        heading: 'What happens after a report',
        blocks: [
          {
            kind: 'paragraph',
            text: 'We review reports, may remove or restrict content, and may warn, suspend or terminate accounts. When we restrict content or an account we will tell the affected person why and explain how to contest the decision, as required by applicable law. [[ENFORCEMENT_DETAILS — to be finalised once the review workflow exists]]',
          },
        ],
      },
      {
        heading: 'Repeat violations',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Accounts that repeatedly violate these guidelines, including repeat copyright infringers, may be permanently terminated.',
          },
        ],
      },
    ],
  },
  {
    slug: 'complaints',
    title: 'Complaints and reports',
    draft: true,
    sections: [
      {
        heading: null,
        blocks: [
          {
            kind: 'paragraph',
            text: '**Effective date:** 1 October 2026',
          },
          {
            kind: 'paragraph',
            text: 'Use this page to report content or an account, to contest a moderation decision, to make a complaint about Bitrate, or to make a privacy request. Send everything to **tesluakevlad@gmail.com**. One address is used for all of it; put the type of message in the subject line so it reaches the right review.',
          },
        ],
      },
      {
        heading: 'How to contact us',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Email **tesluakevlad@gmail.com** with one of the subject lines below.',
          },
          {
            kind: 'table',
            header: ['Subject line', 'Use it to', 'Include'],
            rows: [
              [
                'Report: content',
                'Report content or an account that is illegal or breaks the [Community Guidelines](community)',
                'The exact URL, why it is illegal or against the guidelines, and your name and email (not required for child sexual abuse material)',
              ],
              [
                'Notice of alleged infringement',
                'Report suspected copyright infringement',
                'Follow [Copyright and notice-and-action](copyright); the five elements listed there are required',
              ],
              [
                'Appeal: decision',
                'Contest a decision we took about your content or account',
                'The account or content concerned, the decision you received, and why you think it is wrong',
              ],
              [
                'Complaint',
                'Complain about the service or how a report was handled',
                'What happened, when, and what outcome you expect',
              ],
              [
                'Privacy request',
                'Ask for access, correction, erasure, restriction, portability, or object to processing',
                'Your account email and the right you want to use; see the [Privacy Policy](privacy)',
              ],
            ],
          },
        ],
      },
      {
        heading: 'What we do with your message',
        blocks: [
          {
            kind: 'list',
            ordered: false,
            items: [
              'We acknowledge receipt.',
              'We assess it in a timely, diligent and objective manner. Appeals are looked at by a person, not decided only by automated means.',
              'We reply with the outcome and the reasons, and tell you how to contest it further.',
              'We aim to reply within [[COMPLAINT_RESPONSE_DAYS]] days. Privacy requests are answered within one month.',
            ],
          },
        ],
      },
      {
        heading: 'If you disagree with our answer',
        blocks: [
          {
            kind: 'paragraph',
            text: 'You can always go to court. In addition:',
          },
          {
            kind: 'list',
            ordered: false,
            items: [
              '**Out-of-court dispute settlement.** If you are in the EU you may take a content-moderation decision to a certified out-of-court dispute settlement body under the Digital Services Act. [[ODS_BODY_NOTE — name a certified body, or state that none is selected yet]]',
              '**Data protection.** You may complain to the President of the Personal Data Protection Office (UODO), https://uodo.gov.pl, or to the authority in your own EU country.',
              '**Consumer matters.** In Poland you can seek help from a consumer ombudsman or the Office of Competition and Consumer Protection (UOKiK), https://uokik.gov.pl.',
            ],
          },
        ],
      },
      {
        heading: 'Notes',
        blocks: [
          {
            kind: 'note',
            text: 'A web form and an in-app report option for tracks, albums and accounts are planned; today the in-app option covers playlists only.',
          },
        ],
      },
    ],
  },
  {
    slug: 'copyright',
    title: 'Copyright and notice-and-action',
    draft: true,
    sections: [
      {
        heading: null,
        blocks: [
          {
            kind: 'paragraph',
            text: '**Effective date:** 1 October 2026',
          },
          {
            kind: 'paragraph',
            text: 'Bitrate respects the rights of creators. This page explains how to tell us about content you believe infringes copyright or is otherwise illegal, and how uploaders can respond. It reflects the notice-and-action rules of the EU Digital Services Act (Art. 16) and the established notice-and-takedown model.',
          },
        ],
      },
      {
        heading: 'How to submit a notice',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Send an email to **tesluakevlad@gmail.com** with the subject "Notice of alleged infringement". A web form is planned but not available yet. Your notice must contain:',
          },
          {
            kind: 'list',
            ordered: true,
            items: [
              '**Your details** — name and email address (not required for notices about child sexual abuse material).',
              '**The content** — the exact URL(s) of the page, track, album or profile you are reporting.',
              '**Your reasons** — a sufficiently substantiated explanation of why the content is illegal or infringing, including, for copyright, what work is infringed and your relationship to it (owner or authorised agent).',
              '**Good-faith statement** — that you believe in good faith that the information in the notice is accurate and complete.',
              '**Signature** — an electronic or physical signature of the owner or authorised agent.',
            ],
          },
          {
            kind: 'paragraph',
            text: 'Incomplete notices may take longer to process or be rejected.',
          },
        ],
      },
      {
        heading: 'What we do',
        blocks: [
          {
            kind: 'list',
            ordered: false,
            items: [
              'We acknowledge receipt of your notice.',
              'We assess it in a timely, diligent and objective manner.',
              'If the notice is justified we remove or disable access to the content and tell the uploader, with the reasons.',
              'We tell you our decision and the available ways to contest it.',
            ],
          },
        ],
      },
      {
        heading: 'Counter-notice',
        blocks: [
          {
            kind: 'paragraph',
            text: 'If your content was removed and you believe that was a mistake, reply to the notification within [[COUNTER_NOTICE_DAYS]] days stating the content concerned, why you believe the removal was wrong (for example that you own the rights or hold a licence), and your contact details. We may restore the content or ask the notifier to pursue the matter in court.',
          },
        ],
      },
      {
        heading: 'Repeat infringers',
        blocks: [
          {
            kind: 'paragraph',
            text: 'We terminate the accounts of users who repeatedly upload infringing content, after warning where appropriate.',
          },
        ],
      },
      {
        heading: 'False notices',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Knowingly submitting a false notice may expose you to legal liability, including damages.',
          },
        ],
      },
      {
        heading: 'US rights holders',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Rights holders who wish to rely on the US Digital Millennium Copyright Act may use the same process. Notices that meet the elements above are treated as DMCA notices. [[DMCA_AGENT — designate an agent with the US Copyright Office only if counsel advises]]',
          },
        ],
      },
      {
        heading: 'Contact',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Vladyslav Tesliuk, Warsaw, Poland — tesluakevlad@gmail.com.',
          },
        ],
      },
    ],
  },
  {
    slug: 'artist-agreement',
    title: 'Artist Agreement',
    draft: true,
    sections: [
      {
        heading: null,
        blocks: [
          {
            kind: 'paragraph',
            text: '**Effective date:** 1 October 2026',
          },
          {
            kind: 'paragraph',
            text: 'This Artist Agreement ("Agreement") is between Vladyslav Tesliuk, Warsaw, Poland ("Bitrate") and the artist account holder ("you"). It applies in addition to the [Terms of Use](terms).',
          },
        ],
      },
      {
        heading: '1. What Bitrate is',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Bitrate is a service you use to host and share your music. Bitrate is not a record label, publisher or manager and **does not acquire ownership of your recordings or compositions**.',
          },
        ],
      },
      {
        heading: '2. Your content and warranties',
        blocks: [
          {
            kind: 'paragraph',
            text: '2.1 "Your Content" means audio, artwork, titles and metadata you upload.',
          },
          {
            kind: 'paragraph',
            text: '2.2 You warrant that, for everything you upload:',
          },
          {
            kind: 'list',
            ordered: false,
            items: [
              'you own it or hold all licences and permissions needed, including for any samples, featured performers and compositions;',
              "uploading it and granting the licence in section 3 does not infringe anyone's rights or any law;",
              'the information you provide about it (title, credits, explicit flag) is accurate.',
            ],
          },
          {
            kind: 'paragraph',
            text: '2.3 You are responsible for rights in both the **recording (master)** and the **underlying composition**. If a collecting society or another party controls part of those rights, you must have authority to upload.',
          },
        ],
      },
      {
        heading: '3. Licence to Bitrate',
        blocks: [
          {
            kind: 'paragraph',
            text: 'You grant Bitrate a non-exclusive, worldwide, royalty-free, revocable licence to host, store, transcode, reproduce, display and stream Your Content on Bitrate, and to create technical copies and previews needed to operate the service. Bitrate does not sublicense Your Content to third parties except service providers acting on its behalf. The licence ends when you remove Your Content or close your account, subject to reasonable backup periods and legal-retention obligations.',
          },
        ],
      },
      {
        heading: '4. Removal and disputes',
        blocks: [
          {
            kind: 'paragraph',
            text: '4.1 You may remove Your Content at any time.',
          },
          {
            kind: 'paragraph',
            text: '4.2 Bitrate may remove or disable content after a valid notice under [Copyright and notice-and-action](copyright), or where required by law or the [Community Guidelines](community). You can contest a decision using the counter-notice process.',
          },
          {
            kind: 'paragraph',
            text: '4.3 Accounts that repeatedly upload infringing content may be terminated.',
          },
        ],
      },
      {
        heading: '5. Indemnity',
        blocks: [
          {
            kind: 'paragraph',
            text: '[[INDEMNITY_CLAUSE — counsel to draft; must be fair under EU rules for unfair terms]]',
          },
        ],
      },
      {
        heading: '6. Payments',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Bitrate does not currently pay royalties or distribute your music to other services. If that changes, separate terms will apply and you will be asked to accept them.',
          },
        ],
      },
      {
        heading: '7. Term and termination',
        blocks: [
          {
            kind: 'paragraph',
            text: 'This Agreement lasts while your artist account is active. Either party may end it by closing the account or notifying the other at tesluakevlad@gmail.com. Sections that by nature should survive (warranties, indemnity, removal) continue.',
          },
        ],
      },
      {
        heading: '8. Governing law',
        blocks: [
          {
            kind: 'paragraph',
            text: '[[GOVERNING_LAW]]. Mandatory consumer-protection rules continue to apply if you act as a consumer.',
          },
        ],
      },
      {
        heading: '9. Contact',
        blocks: [
          {
            kind: 'paragraph',
            text: 'Vladyslav Tesliuk, Warsaw, Poland — tesluakevlad@gmail.com.',
          },
        ],
      },
    ],
  },
]

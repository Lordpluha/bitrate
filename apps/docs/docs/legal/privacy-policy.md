---
id: privacy-policy
title: Privacy Policy
draft: true
---

:::info[Published]
This is the published text, served at bitrate.me/legal/privacy and artists.bitrate.me/legal/privacy.
The apps hold their own copy in `src/shared/legal/documents.ts`; change all three together.
`draft: true` above only keeps the legal folder out of the docs site's production build, like the
other legal sources; it says nothing about the policy's status.
:::

**Effective date:** 30 December 2026. **Last updated:** 30 December 2026.

This policy explains what personal data Bitrate collects when you use the listener app at bitrate.me and the artist portal at artists.bitrate.me, why we collect it, who we share it with, how long we keep it and what rights you have.

## 1. Who is responsible

The controller of your personal data is Vladyslav Tesliuk, Warsaw, Poland, a private individual ("Bitrate", "we"). Contact for privacy matters: tesluakevlad@gmail.com. We have not appointed a data protection officer because the GDPR does not require one for a service of this size and kind (Art. 37); please send every privacy question to the address above.

## 2. Who this applies to

Bitrate is for people aged **16 or over**. We do not knowingly collect data from younger children; contact us if you believe a child has registered so we can delete the account.

## 3. What we collect, why, and on what legal basis

| Data | Purpose | Legal basis (GDPR Art. 6) |
|---|---|---|
| Email, username, password hash, avatar, profile description, interface language | Create and run your account, send service emails (verification, password reset) | Contract (6(1)(b)) |
| Two-factor secret (if you enable 2FA), sessions and device records | Secure sign-in, keep you signed in, show your devices | Contract; legitimate interest in security (6(1)(f)) |
| Sign-in identity from Google or Facebook (provider account id, email, name) | Sign in with a social account (see section 4) | Contract |
| Playlists, likes, follows, notifications | Provide the features you use | Contract |
| Listening history, search history, player state | Provide recents, queue and recommendations-related features | Contract; legitimate interest in improving the service |
| Content you upload (audio, covers, titles, metadata), if you are an artist | Host and stream your releases | Contract |
| IP address and request details, recorded for write operations in an audit log | Security, abuse prevention and accountability | Legitimate interest (6(1)(f)) |
| Error reports, performance traces and, for a sample of sessions, session recordings (Sentry) | Find and fix bugs | Legitimate interest in keeping the service working (6(1)(f)); see section 5 |
| Reports you file, and reports filed about you | Moderation and legal compliance | Legal obligation (6(1)(c)); legitimate interest |
| Records of the Terms of Use and Community Guidelines version you accepted, the Privacy Policy version shown to you, and when | Prove consent and contractual acceptance | Legal obligation; legitimate interest |
| Support conversations: the messages you send to the support assistant or our team on the website or in Telegram, the channel and your Telegram chat id, your language, and, if you are signed in on the website, the link to your account | Answer your support questions, and hand them to a person when the assistant cannot help (section 11) | Legitimate interest in helping users (6(1)(f)); contract (6(1)(b)) when the question is about your account |
| AI promotion, if you are an artist and it is enabled for you: the promotion profile you fill in (goal, channels, weekly hours, audience countries and description, words and example posts that describe how you write, and whether you write about yourself in the feminine, masculine or neutral form), the plans and post drafts generated for your releases and your edits to them, and a record of each AI request (task, model, tokens, cost, outcome) | Write promotion plans and posts for your releases, and keep AI costs within your plan's limit (section 11) | Contract (6(1)(b)) |

Where we rely on legitimate interest you may object (section 9).

## 4. Data we receive from Google

If you choose **Sign in with Google**, Bitrate asks Google only for the basic sign-in scopes **openid**, **email** and **profile**. From Google we receive your Google account id, your email address, whether Google has verified that address, and your name. We do not request access to Gmail, Google Drive, Contacts, Calendar, YouTube or any other Google data.

We use this data only to create your Bitrate account or find your existing one, to sign you in, and to contact you about your account. Your name is used to suggest your initial username. The Google token is used once, right after you sign in, to read the details above, and is then discarded: we do not store Google access or refresh tokens.

We do not sell data received from Google, do not use it for advertising, do not use it to train artificial-intelligence or machine-learning models, and do not let people read it except where you ask us to, for security purposes, or where the law requires it. We transfer it only to the providers in section 6 that we need to run the service, or where the law requires it.

Bitrate's use and transfer to any other app of information received from Google APIs will adhere to the Google API Services User Data Policy (https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements.

You can revoke Bitrate's access to your Google account at any time at https://myaccount.google.com/permissions. To have the data we received from Google deleted, delete your account or write to us (section 9).

## 5. Cookies and similar technologies

Bitrate sets cookies that are **strictly necessary** to sign you in and keep your session secure: your session tokens, a short-lived token while you complete two-factor sign-in, and two short-lived cookies during social sign-in (one protects the sign-in from forgery, the other remembers that you accepted these documents while you are at the provider). They do not require consent. We do not use advertising or analytics cookies.

In the listener web app and the artists portal, our error-monitoring tool (Sentry) records error details and, for about one in ten sessions and for every session in which an error occurs, a session replay of how the interface was used. Replays mask all text and everything you type, and block images and media, so they show the layout of the page, clicks and navigation, not what you read or enter. We use replays only to find and fix bugs, on the basis of our legitimate interest in a working service. You can object at any time by writing to us (section 9).

While you use the support chat on the website, your browser keeps the conversation's id and a guest access token in session storage, so reloading the page finds the chat again. They are strictly necessary for the chat you opened and are deleted when you close the tab.

## 6. Who receives your data

We use service providers (processors) under data processing agreements:

| Provider | What reaches it | Location / transfer safeguard |
|---|---|---|
| netcup GmbH (hosting) | All data processed by the service, including the database and uploaded files, which we store on our own server | Servers in Vienna, Austria (EU) |
| Cloudflare, Inc. (DNS, network delivery and protection) | Every request to Bitrate, including your IP address | Global network; USA, EU–US Data Privacy Framework |
| Functional Software, Inc. (Sentry) | Errors, traces, session replays | Data stored in the EU (Germany); Standard Contractual Clauses for access from the USA |
| Resend, Inc. (email delivery) | Your email address and the content of service emails | USA, Standard Contractual Clauses |
| Google LLC (if you use Google sign-in) | Sign-in identity | USA, EU–US Data Privacy Framework |
| Meta Platforms Ireland Ltd (if you use Facebook sign-in) | Sign-in identity | Ireland (EU); Meta Platforms, Inc. under the EU–US Data Privacy Framework |
| Anthropic, PBC (support assistant) | The messages you send to the support assistant and the help-centre text found for them, to write an answer | USA, Standard Contractual Clauses |
| OpenAI, L.L.C. (help-centre search) | Help-centre articles and the support message used to search them | USA, Standard Contractual Clauses |
| Anthropic, PBC (AI promotion for artists) | Your artist name and profile description, your promotion profile, the details of the release being promoted (title, type, release date, track titles, genres, countries) and the posts to translate or check. Text you write with contact details in it is refused, so they are never sent | USA, Standard Contractual Clauses |

Anthropic and OpenAI process support and promotion data only to provide their service to us and may not use it to train their models.

If you write to Bitrate in Telegram, Telegram carries the messages between you and us under its own privacy policy: you chose that channel, and Telegram is not our processor. We receive your chat id, your language and the messages you send.

We do not sell personal data. Other users see the profile information, playlists and public activity you choose to make public in the product. We may disclose data when required by law or to protect rights.

## 7. Transfers outside the EEA

Our database and file storage stay in the EU. Some providers in section 6 are based in the USA. Where the provider is certified under the EU–US Data Privacy Framework we rely on the European Commission's adequacy decision for it (GDPR Art. 45); otherwise we rely on the Standard Contractual Clauses adopted by the Commission (Art. 46(2)(c)).

## 8. How long we keep data

- **Account data:** while your account exists, and deleted within 30 days after you delete it, except records we must keep for legal reasons.
- **Listening and search history:** while your account exists. You can clear your listening history at any time.
- **Audit logs, including IP addresses:** 12 months.
- **Moderation records and reports:** 3 years after the case is closed.
- **Support conversations:** 90 days after the last message, or sooner when a conversation linked to your account is deleted with the account.
- **AI promotion data:** while your artist account exists, and deleted with it.
- **Records of the document versions you accepted:** while your account exists and for 3 years after, to prove acceptance.

## 9. Your rights

Under GDPR you have the right to: access your data (Art. 15), correct it (16), have it erased (17), restrict processing (18), receive it in a portable format (20), object to processing based on legitimate interest (21), and withdraw consent at any time where processing is based on consent. Contact tesluakevlad@gmail.com. We aim to respond within one month.

You can change your profile, clear your listening history and delete your account in the app, and artists can delete their account in the artist portal. Other requests, including a copy of your data, are handled by email: write to us from the address on your account so we can confirm it is you.

**How to delete your data.** Artists can delete their account under Settings in the artist portal. Listeners can delete theirs under Settings, Account, or email tesluakevlad@gmail.com from the address on their Bitrate account with the subject "Delete my account". We then delete the account and the data linked to it, including the sign-in identity received from Google or Facebook, within 30 days. Until then you can keep an account you deleted yourself by logging in again. To also remove Bitrate from your Facebook account, open Facebook Settings, then Apps and websites (https://www.facebook.com/settings?tab=applications), choose Bitrate and remove it; for Google, use https://myaccount.google.com/permissions.

You also have the right to lodge a complaint with the Polish supervisory authority, the President of the Personal Data Protection Office (**UODO**), ul. Stawki 2, 00-193 Warsaw, https://uodo.gov.pl, or with the authority in your own EU country.

## 10. Security

We use technical and organisational measures including hashed passwords, optional two-factor authentication, encrypted connections, access controls and account lockout after repeated failed sign-ins. No system is perfectly secure; we handle personal-data breaches as required by GDPR Art. 33–34.

## 11. Automated decisions

We do not make decisions that produce legal effects on you based solely on automated processing.

Answers from the support assistant are written automatically by an AI model. They are information only: they have no legal effect on you, can be wrong, and never change your account. You can ask for a person at any time, and the assistant hands the conversation to our team when it cannot help.

Promotion plans and posts for artists are written automatically by an AI model. They are suggestions only: they have no legal effect on you, can be wrong, and you decide what to use, edit or publish.

## 12. Changes

We will tell you about material changes before they take effect and record the version you accept. The date at the top of this page shows when it was last updated.
